import json
import re
import random


from datetime import timedelta

from django.http import HttpRequest, JsonResponse
from django.db import transaction
from django.utils import timezone
from django.views import View

from django.views.decorators.csrf import csrf_exempt
from django.utils.timezone import now
from .models import GameResult


from .auth import (
    create_session_token,
    OtpDispatchError,
    OtpVerifyError,
    get_session_times,
    hash_session_token,
    dispatch_otp,
    verify_otp_via_gateway,
    verify_password,
)
from .models import (
    AppUser,
    AppUserMember,
    AuthSession,
    OtpChallenge,
    SortonymWord,
)


def _normalize_phone(raw: str) -> str:
    return re.sub(r'\D+', '', (raw or '').strip())


def _get_bearer_token(request: HttpRequest) -> str | None:
    auth_header = request.headers.get('Authorization')
    if not auth_header:
        return None

    prefix = 'Bearer '
    if not auth_header.startswith(prefix):
        return None

    token = auth_header[len(prefix):].strip()
    return token or None


def _get_session(request: HttpRequest) -> AuthSession | None:
    token = _get_bearer_token(request)
    if not token:
        return None

    token_hash = hash_session_token(token)
    return (
        AuthSession.objects.select_related('user', 'member')
        .filter(
            token_hash=token_hash,
            revoked_at__isnull=True,
            expires_at__gt=timezone.now(),
        )
        .first()
    )


def _json_body(request: HttpRequest) -> dict:
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode('utf-8'))
    except json.JSONDecodeError:
        return {}


class HealthView(View):
    def get(self, request: HttpRequest) -> JsonResponse:
        return JsonResponse({'status': 'ok'})


class ApiLoginView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        username_raw = (payload.get('username') or '').strip()
        password = (payload.get('password') or '').strip()

        if not username_raw or not password:
            return JsonResponse({'error': 'Please enter username and password.'}, status=400)

        members_qs = AppUserMember.objects.select_related('user').filter(user__is_active=True)
        if '@' in username_raw:
            members_qs = members_qs.filter(email__iexact=username_raw)
        else:
            phone = _normalize_phone(username_raw)
            if not phone:
                return JsonResponse({'error': 'Please enter username and password.'}, status=400)
            members_qs = members_qs.filter(phone=phone)

        members = list(members_qs)
        if not members:
            return JsonResponse({'error': 'Invalid username or password.'}, status=401)

        matched_user = None
        matched_member = None
        for member in members:
            user = member.user
            if verify_password(
                password,
                salt_b64=user.password_salt_b64,
                password_hash_b64=user.password_hash_b64,
                iterations=user.password_iterations,
            ):
                matched_user = user
                matched_member = member
                break

        if matched_user is None:
            return JsonResponse({'error': 'Invalid username or password.'}, status=401)

        raw_token = create_session_token()
        times = get_session_times()
        AuthSession.objects.create(
            user=matched_user,
            member=matched_member,
            token_hash=hash_session_token(raw_token),
            created_at=times.created_at,
            expires_at=times.expires_at,
        )

        return JsonResponse(
            {
                'token': raw_token,
                'expires_at': times.expires_at.isoformat(),
                'user': {
                    'id': matched_user.id,
                    'username': matched_user.username,
                },
            }
        )


class ApiMeView(View):
    def get(self, request: HttpRequest) -> JsonResponse:
        session = _get_session(request)
        if session is None or not session.user.is_active:
            return JsonResponse({'error': 'Unauthorized'}, status=401)

        if session.member is None:
            return JsonResponse({'error': 'Unauthorized'}, status=401)

        return JsonResponse(
            {
                'user': {
                    'id': session.user.id,
                    'username': session.user.username,
                    'team_no': session.user.team_no,
                },
                'member': {
                    'id': session.member.id,
                    'member_id': session.member.member_id,
                    'name': session.member.name,
                    'email': session.member.email,
                    'phone': session.member.phone,
                },
            }
        )


class ApiLogoutView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        session = _get_session(request)
        if session is None:
            return JsonResponse({'ok': True})

        session.revoked_at = timezone.now()
        session.save(update_fields=['revoked_at'])
        return JsonResponse({'ok': True})


class ApiOtpRequestView(View):
    OTP_TTL = timedelta(minutes=5)

    def post(self, request: HttpRequest) -> JsonResponse:
        payload = _json_body(request)
        channel = (payload.get('channel') or '').strip().lower()
        phone = _normalize_phone(payload.get('phone') or payload.get('username') or '')
        email = (payload.get('email') or payload.get('username') or '').strip()
        team_no_raw = payload.get('team_no')

        if channel not in {'whatsapp', 'email'}:
            return JsonResponse({'error': 'Invalid OTP channel.'}, status=400)

        if channel == 'whatsapp' and not phone:
            return JsonResponse({'error': 'Please enter mobile number.'}, status=400)
        if channel == 'email' and not email:
            return JsonResponse({'error': 'Please enter email id.'}, status=400)

        if channel == 'whatsapp':
            members_qs = AppUserMember.objects.select_related('user').filter(
                phone=phone, user__is_active=True
            )
        else:
            members_qs = AppUserMember.objects.select_related('user').filter(
                email__iexact=email, user__is_active=True
            )

        if team_no_raw:
            try:
                members_qs = members_qs.filter(user__team_no=int(team_no_raw))
            except ValueError:
                return JsonResponse({'error': 'Invalid team number.'}, status=400)

        members = list(members_qs)
        if not members:
            return JsonResponse({'error': 'User not registered.'}, status=404)

        member = members[0]

        try:
            dispatch_otp(channel=channel, identifier=member.phone or member.email, display_name=member.name)
        except OtpDispatchError as exc:
            return JsonResponse({'error': str(exc)}, status=502)

        now = timezone.now()
        expires_at = now + self.OTP_TTL

        with transaction.atomic():
            OtpChallenge.objects.create(
                identifier=member.phone or member.email,
                member=member,
                created_at=now,
                expires_at=expires_at,
            )

        return JsonResponse({'expires_at': expires_at.isoformat()})


class ApiOtpVerifyView(View):
    def post(self, request: HttpRequest) -> JsonResponse:
        return JsonResponse({'error': 'OTP verification not required'}, status=400)


# ======================================================
#  SORTONYM GAME API (NEW)
# ======================================================

def get_game_round(request: HttpRequest) -> JsonResponse:
    """
    Returns ONE game round from sortonym_words table.
    """
    row = SortonymWord.objects.order_by('?').first()

    if not row:
        return JsonResponse({'error': 'No words found'}, status=404)

    words = [
        {'id': 1, 'text': row.synonym1, 'type': 'syn'},
        {'id': 2, 'text': row.synonym2, 'type': 'syn'},
        {'id': 3, 'text': row.synonym3, 'type': 'syn'},
        {'id': 4, 'text': row.synonym4, 'type': 'syn'},
        {'id': 5, 'text': row.antonym1, 'type': 'ant'},
        {'id': 6, 'text': row.antonym2, 'type': 'ant'},
        {'id': 7, 'text': row.antonym3, 'type': 'ant'},
        {'id': 8, 'text': row.antonym4, 'type': 'ant'},
    ]

    random.shuffle(words)

    return JsonResponse(
        {
            'round_id': row.word_id,
            'anchor_word': row.anchor_word,
            'words': words,
        }
    )
@csrf_exempt
def save_game_result(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST required"}, status=405)

    payload = json.loads(request.body)

    result = GameResult.objects.create(
        game_id=payload["game_id"],
        game_name="Sortonym",
        player_id=payload["player_id"],

        start_time=payload["start_time"],
        end_time=payload["end_time"],
        duration=payload["duration"],

        absolute_score=payload["absolute_score"],
        percentage_score=payload["percentage_score"],

        game_session_data=json.dumps(payload["game_session_data"]),
        words_played=payload["words_played"],

        created_at=now(),
    )

    # ✅ IMPORTANT RETURN
    return JsonResponse({
        "status": "saved",
        "result_id": result.result_id
    })


def get_latest_result(request, player_id):
    result = (
        GameResult.objects
        .filter(player_id=player_id)
        .order_by("-created_at")
        .first()
    )

    if not result:
        return JsonResponse({"error": "No result found"}, status=404)

    return JsonResponse({
        "game_name": result.game_name,
        "absolute_score": result.absolute_score,
        "percentage_score": result.percentage_score,
        "duration": result.duration,
        "words_played": result.words_played,
        "game_session_data": result.game_session_data,
        "created_at": result.created_at.isoformat(),
    })

    

