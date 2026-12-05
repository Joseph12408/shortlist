import { toast } from "@/lib/toast";
import { useSubscriptionStore } from "@/lib/store/useSubscriptionStore";

/**
 * Shared client handling for a /api/parse response, used by every place a
 * resume can be uploaded (Analysis page, builder landing, reference resume).
 *
 * Returns true when the free monthly upload cap was hit: the user has been told
 * why and sent to pricing, and the caller should stop. On a successful parse it
 * also bumps the upload count shown on the dashboard.
 */
export function handleUploadLimit(
    res: Response,
    data: { success?: boolean; error?: string; message?: string } | null | undefined,
    goToPricing: () => void
): boolean {
    if (res.status === 402 && data?.error === "upload_limit_reached") {
        toast.error(
            data.message ||
                "You've used this month's free resume uploads. Upgrade to Pro for unlimited uploads."
        );
        goToPricing();
        return true;
    }

    if (data?.success) {
        const { uploads } = useSubscriptionStore.getState();
        if (uploads && uploads.limit !== null) {
            useSubscriptionStore.setState({ uploads: { ...uploads, used: uploads.used + 1 } });
        }
    }
    return false;
}
