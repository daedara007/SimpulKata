import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { authModel } from '../models/authModel';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
  },
  {
    path: '/privasi',
    name: 'privacy',
    alias: ['/privacy', '/privacy-policy'],
    component: () => import('../views/PrivacyPolicyView.vue'),
  },
  {
    path: '/ketentuan',
    name: 'terms',
    alias: ['/terms', '/terms-of-service', '/syarat-ketentuan'],
    component: () => import('../views/TermsOfServiceView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/AuthView.vue'),
    meta: { guestOnly: true },
    props: { initialTab: 'login' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/AuthView.vue'),
    meta: { guestOnly: true },
    props: { initialTab: 'register' },
  },
  {
    path: '/app',
    component: () => import('../views/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: '/dashboard',
        name: 'dashboard',
        alias: '/transcribe',
        component: () => import('../views/TranscribeView.vue'),
      },
      {
        path: '/history',
        name: 'history',
        component: () => import('../views/HistoryView.vue'),
      },
      {
        path: '/transcripts/:id',
        name: 'transcript-detail',
        alias: '/history/:id',
        component: () => import('../views/TranscriptDetailView.vue'),
      },
      {
        path: '/transactions',
        name: 'transactions',
        alias: '/orders',
        component: () => import('../views/UserTransactionsView.vue'),
      },
      {
        path: '/admin',
        redirect: '/admin/users',
      },
      {
        path: '/admin/users',
        name: 'admin-users',
        component: () => import('../views/AdminUsersView.vue'),
        meta: { requiresAdmin: true },
      },
      {
        path: '/admin/logs',
        name: 'admin-logs',
        component: () => import('../views/AdminLogsView.vue'),
        meta: { requiresAdmin: true },
      },
      {
        path: '/admin/transactions',
        name: 'admin-transactions',
        component: () => import('../views/AdminTransactionsView.vue'),
        meta: { requiresAdmin: true },
      },
    ],
  },
  // Backward compatibility: redirect anchor-like paths
  {
    path: '/auth',
    redirect: '/login',
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' };
    }
    return { top: 0, behavior: 'smooth' };
  },
});

// Navigation Guards: Proteksi rute privat dan tamu
router.beforeEach((to, _from, next) => {
  const token = authModel.getStoredToken();
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const requiresAdmin = to.matched.some((record) => record.meta.requiresAdmin);
  const guestOnly = to.matched.some((record) => record.meta.guestOnly);

  if (requiresAuth && !token) {
    return next({ name: 'login', query: { redirect: to.fullPath } });
  }

  if (requiresAdmin) {
    const user = authModel.getStoredUser();
    if (!user || user.role !== 'admin') {
      return next({ name: 'dashboard' });
    }
  }

  if (guestOnly && token) {
    return next({ name: 'dashboard' });
  }

  next();
});

export default router;
