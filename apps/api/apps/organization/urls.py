from django.urls import path

from . import views

urlpatterns = [
    path("units/", views.UnitListView.as_view(), name="org-unit-list"),
    path("units/<int:pk>/", views.UnitDetailView.as_view(), name="org-unit-detail"),
    path("units/<int:pk>/history/", views.UnitHistoryView.as_view(), name="org-unit-history"),
    path("change-requests/", views.ChangeRequestListCreateView.as_view(), name="org-change-list"),
    path(
        "change-requests/<int:pk>/",
        views.ChangeRequestDetailView.as_view(),
        name="org-change-detail",
    ),
    path(
        "change-requests/<int:pk>/approve/",
        views.ChangeRequestApproveView.as_view(),
        name="org-change-approve",
    ),
    path(
        "change-requests/<int:pk>/reject/",
        views.ChangeRequestRejectView.as_view(),
        name="org-change-reject",
    ),
    path(
        "change-requests/<int:pk>/withdraw/",
        views.ChangeRequestWithdrawView.as_view(),
        name="org-change-withdraw",
    ),
]
