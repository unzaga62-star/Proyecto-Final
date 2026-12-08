const MIN_INTERVAL_MS = 200;

let nextRequestAt = 0;
let queue: Promise<void> = Promise.resolve();

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function waitForGitHubRateLimit(): Promise<void> {
    const scheduledRequest = queue.then(async () => {
        const waitMs = Math.max(0, nextRequestAt - Date.now());

        if (waitMs > 0) {
            await sleep(waitMs);
        }

        nextRequestAt = Date.now() + MIN_INTERVAL_MS;
    });

    queue = scheduledRequest.catch(() => undefined);

    return scheduledRequest;
}

export function resetGitHubRateLimiter(): void {
    nextRequestAt = 0;
    queue = Promise.resolve();
}