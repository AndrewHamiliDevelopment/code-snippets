import os


def get_required_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"Missing required environment variable: {name}")
    return value


def get_config() -> dict[str, str]:
    return {
        "source_dir": os.getenv("SOURCE_DIR", "dump"),
        "output_dir": os.getenv("OUTPUT_DIR", "output"),
        "run_mode": os.getenv("RUN_MODE", "dev"),
    }


if __name__ == "__main__":
    print(get_config())
