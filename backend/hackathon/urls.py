from django.urls import path

from .views import (
    HealthView,
    ApiLoginView,
    ApiLogoutView,
    ApiMeView,
    ApiOtpRequestView,
    ApiOtpVerifyView,
    get_game_round,
    save_game_result,
    get_latest_result,
)

urlpatterns = [
    # Health check
    path('', HealthView.as_view(), name='health'),

    # Auth APIs
    path('api/login', ApiLoginView.as_view(), name='api_login'),
    path('api/otp/request', ApiOtpRequestView.as_view(), name='api_otp_request'),
    path('api/otp/verify', ApiOtpVerifyView.as_view(), name='api_otp_verify'),
    path('api/me', ApiMeView.as_view(), name='api_me'),
    path('api/logout', ApiLogoutView.as_view(), name='api_logout'),

    # Sortonym Game APIs
    path('api/game/round/', get_game_round, name='api_game_round'),

    # Save result (POST)
    path('api/game/result/', save_game_result, name='save_game_result'),

    # Fetch latest result (GET)  ✅ FIXED TO <str:player_id>
    path(
        'api/game/result/latest/<str:player_id>',
        get_latest_result,
        name='get_latest_result'
    ),
]
