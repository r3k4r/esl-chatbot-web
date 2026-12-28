import { useAuthStore } from "~~/stores/auth";

export default defineNuxtRouteMiddleware(async (to) => {
    // Captured before the await: on the server the Nuxt context is gone after it
    // (and the try/catch), so later composables are re-entered through the app.
    const nuxtApp = useNuxtApp();
    const authStore = useAuthStore();

    if (!authStore.isCheckedUser) {
        try {
            await authStore.fetchUser();
        } catch {
            // fetchUser handles its own failures; never block navigation on it.
        }
    }

    return nuxtApp.runWithContext(() => {
        const isAuthenticated = authStore.getIsAuthenticated;
        const requiresAuth = to.meta.requiresAuth || false;
        const guestOnly = to.meta.guestOnly || false;
        const requiresAdmin = to.meta.requiresAdmin || false;

        // The server didn't answer, so we don't know: only a real "no" goes to /signin.
        if (!isAuthenticated && requiresAuth && !authStore.isCheckedUser) {
            return abortNavigation(createError({ statusCode: 503, message: 'Could not reach the server', fatal: true }));
        }

        if (!isAuthenticated && requiresAuth) {
            return navigateTo('/signin');
        }

        if (isAuthenticated && guestOnly) {
            return navigateTo('/dashboard');
        }

        // Admin-only routes: non-admins get bounced to the dashboard.
        const { isAdmin, isStaff } = useRole();
        if (requiresAdmin && !isAdmin.value) {
            return navigateTo('/dashboard');
        }

        // Learner-only routes (AI chat, Voice Lab, vocabulary, goals, billing, lessons):
        // teachers and admins aren't learners — the API refuses their AI use too.
        if (to.meta.learnerOnly && isStaff.value) {
            return navigateTo('/dashboard');
        }
    });
});
