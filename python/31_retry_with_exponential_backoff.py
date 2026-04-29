"""
Retry with Exponential Backoff
Used by the MyBSS API Wrapper Lambda. The solution design specifies max 3
retries with exponential backoff. Records that exhaust all retries go to the
Dead Letter Queue. This snippet provides a generic retry decorator and a
specific wrapper for SOAP API calls.
"""

import time
import logging

log = logging.getLogger("etl")


def retry_with_backoff(
    func,
    args: tuple = (),
    kwargs: dict = None,
    max_retries: int = 3,
    base_delay: float = 1.0,
    backoff_factor: float = 2.0,
    retryable_exceptions: tuple = (Exception,),
):
    """
    Call func(*args, **kwargs) with exponential backoff on failure.

    Delays: 1s → 2s → 4s (with default base_delay=1 and backoff_factor=2).
    Raises the last exception when all retries are exhausted.
    """
    if kwargs is None:
        kwargs = {}

    last_error: Exception | None = None

    for attempt in range(1, max_retries + 1):
        try:
            return func(*args, **kwargs)
        except retryable_exceptions as exc:
            last_error = exc
            if attempt == max_retries:
                log.error(
                    "All %d retries exhausted for %s: %s",
                    max_retries, func.__name__, exc,
                )
                raise

            delay = base_delay * (backoff_factor ** (attempt - 1))
            log.warning(
                "Attempt %d/%d failed for %s: %s. Retrying in %.1fs…",
                attempt, max_retries, func.__name__, exc, delay,
            )
            time.sleep(delay)

    raise last_error


# ── Concrete usage for the MyBSS API Wrapper Lambda ─────────────────────────

class MyBSSAPIError(Exception):
    """Raised when CreateCharge returns an error or SOAP fault."""


def load_charge_with_retry(charge: dict, api_key: str) -> str:
    """
    Post a single charge to MyBSS with up to 3 retries.
    Returns the charge ID. Raises MyBSSAPIError after all retries fail.
    Import call_create_charge from 30_call_soap_createcharge.py.
    """
    from etl_snippets._30_call_soap_createcharge_stub import call_create_charge  # replace with real import

    return retry_with_backoff(
        call_create_charge,
        args=(charge, api_key),
        max_retries=3,
        base_delay=1.0,
        backoff_factor=2.0,
        retryable_exceptions=(Exception,),
    )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    call_count = 0

    def flaky_function():
        global call_count
        call_count += 1
        if call_count < 3:
            raise ConnectionError(f"Simulated failure on attempt {call_count}")
        return "SUCCESS"

    result = retry_with_backoff(flaky_function, max_retries=3)
    print(f"Result: {result} (succeeded on attempt {call_count})")
