import { useAuthStore } from "~~/stores/auth";

export default defineNuxtRouteMiddleware(async (to) => {
    // Captured before the await: on the server the Nuxt context is gone after it
    // (and the try/catch), so later composables are re-entered through the app.
    const nuxtApp = useNuxtApp();
    const authStore = useAuthStore();

    if (!authStore.isCheckedUser) {
        // The server got no answer about this user. Hydrate the page exactly as it was sent;
        // plugins/auth-session.client.ts asks again right after and re-runs these rules.
        if (import.meta.client && nuxtApp.isHydrating && nuxtApp.payload.serverRendered) return;

        try {
            await authStore.fetchUser();
        } catch {
            // fetchUser handles its own failures; never block navigation on it.
        }
    }

    // Still unknown (429, 5xx, offline): not the same as signed out, so don't send them to
    // sign in. The dashboard layout shows no page and no menu until the user is known, and
    // every rule below runs then (see useSessionCheck).
    if (!authStore.isCheckedUser) return;

    return nuxtApp.runWithContext(() => {
        const isAuthenticated = authStore.getIsAuthenticated;
        const requiresAuth = to.meta.requiresAuth || false;
        const guestOnly = to.meta.guestOnly || false;
        const requiresAdmin = to.meta.requiresAdmin || false;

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
