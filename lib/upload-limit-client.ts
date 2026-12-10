import { toast } from "@/lib/toast";

/**
 * Shared client handling for a /api/parse response, used by every place a
 * resume can be uploaded (Analysis page, builder landing, reference resume).
 *
 * Free users are only told about the monthly limit when they hit it (the
 * limits themselves are listed on the pricing page). Returns true when the
 * limit was hit: the user has been told why and sent to pricing, and the
 * caller should stop.
 */
export function handleUploadLimit(
    res: Response,
    data: { error?: string; message?: string } | null | undefined,
    goToPricing: () => void
): boolean {
    if (res.status === 402 && data?.error === "upload_limit_reached") {
        toast.error(
            data.message ||
                "You've used this month's free resume analyses. Upgrade to Pro for unlimited analyses."
        );
        goToPricing();
        return true;
    }
    return false;
}
