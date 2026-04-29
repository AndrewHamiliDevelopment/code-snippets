# Python ETL Snippets

This folder contains two sets of Python snippets:

- **Part 1 (01–18):** General ETL fundamentals — file I/O, CSV/JSON/XML parsing, transforms, DB loading, batching, quality checks, and a mini pipeline. Study these first.
- **Part 2 (19–35):** Project-specific snippets for the IoTA B2B Billing ETL Middleware. These map directly to each Lambda and integration point in the solution design.

---

## Part 1 — ETL Fundamentals (study first)

| File | Topic |
|------|-------|
| `01_list_files.py` | List files in a directory |
| `02_read_text_files.py` | Read text files |
| `03_write_text_file.py` | Write text files |
| `04_parse_csv.py` | Parse CSV (standard) |
| `05_write_csv.py` | Write CSV output |
| `06_parse_json.py` | Parse JSON files |
| `07_write_json.py` | Write JSON output |
| `08_parse_xml.py` | Parse XML files |
| `09_transform_records.py` | Normalize / transform rows |
| `10_filter_and_deduplicate.py` | Filter invalid rows, remove duplicates |
| `11_merge_datasets.py` | Join two datasets by key |
| `12_load_to_sqlite.py` | Load records into SQLite |
| `13_incremental_watermark_etl.py` | Process only new records (delta load) |
| `14_error_handling_and_logging.py` | Try/except, logging basics |
| `15_env_config.py` | Read configuration from environment variables |
| `16_batch_chunk_processing.py` | Process large datasets in chunks |
| `17_data_quality_checks.py` | Validate required fields, numeric ranges |
| `18_orchestrate_etl_pipeline.py` | Mini end-to-end pipeline (extract → transform → load) |

---

## Part 2 — IoTA Billing ETL Middleware (project-specific)

These snippets match the Lambda functions and AWS integrations described in the solution design document.

### Extract Phase — SF_SOURCE_ETL_0

| File | Topic |
|------|-------|
| `19_download_from_sftp.py` | Download AERIS invoice XML via SFTP |
| `20_s3_read_and_write.py` | GET / PUT files on S3 (raw landing, drop zone, archive) |
| `22_read_config_from_s3.py` | Load `format.json`, `field-mapping.json`, `chargecode-map.json`, `fa-msisdn.json` from Config Bucket |

### Parse and Validate Phase — SF_SOURCE_ETL_1

| File | Topic |
|------|-------|
| `23_parse_csv_with_format_config.py` | Config-driven CSV parsing (M360, RCS/RBM) |
| `24_parse_xml_with_xpath.py` | XPath-based XML extraction (AERIS invoice XML, OGW) |
| `25_parse_json_with_field_paths.py` | Dot-notation JSON field extraction (M360 JSON, OGW JSON) |
| `26_validate_charge_record.py` | Validate required fields, positive PHP amount, FA lookup, date format, duplicate check |
| `27_send_to_sqs_dlq.py` | Send rejected records to SQS Dead Letter Queue |

### Transform to D4 Phase — SF_SOURCE_ETL_2

| File | Topic |
|------|-------|
| `28_build_d4_payload.py` | Map source fields → D4 schema using field mapping + ChargeCode + FA-MSISDN configs |
| `29_convert_to_unix_timestamp.py` | Parse source date strings and convert to Unix timestamp for `effectiveDate` |

### MyBSS Load Phase — SF_BSS_ETL_1

| File | Topic |
|------|-------|
| `30_call_soap_createcharge.py` | Build and send SOAP `CreateCharge` API call (WAROP-00209) |
| `31_retry_with_exponential_backoff.py` | Retry failed API calls (max 3 retries, exponential delay) |

### Cross-Cutting (all Lambdas)

| File | Topic |
|------|-------|
| `32_lambda_handler_structure.py` | Standard AWS Lambda handler pattern, Step Function I/O |
| `33_read_from_secrets_manager.py` | Retrieve SFTP credentials and MyBSS API key from Secrets Manager |
| `34_send_ses_notification.py` | Send ETL start / complete / load complete emails via SES |
| `35_structured_cloudwatch_logging.py` | JSON-structured logging for CloudWatch Insights queries |

---

## Notes

- Part 1 uses the Python standard library only.
- Part 2 requires `boto3` (included in Lambda runtime) and `paramiko` (SFTP), `requests` (SOAP).
- Replace placeholder bucket names, secret names, and API URLs with real values from your environment.
- Never hardcode credentials — always use `33_read_from_secrets_manager.py`.

---

## LocalStack (local AWS emulation)

Part 2 snippets call real AWS services (S3, SQS, Secrets Manager, SES). Use LocalStack to run them locally without touching a real AWS account.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) running
- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) (optional, for manual inspection)

### Start LocalStack

```bash
# from the project root
docker compose up -d
```

LocalStack starts on `http://localhost:4566`. The init script `localstack/init/01_setup.sh` runs automatically and creates:

| Resource | Name |
|----------|------|
| S3 buckets | `iota-raw-landing-bucket`, `iota-config-bucket`, `iota-billing-dropzone`, `iota-archive-bucket` |
| SQS queue | `iota-etl-dlq` |
| Secrets | `iota/sftp-credentials`, `iota/mybss-api-key` |
| SES identity | `etl-alerts@andrewhamili.com` |

### Run Python snippets against LocalStack

```bash
cd python/

# Activate virtual environment (one-time setup)
python3 -m venv .venv
source .venv/bin/activate        # macOS / Linux
pip install -r requirements.txt

# Point boto3 at LocalStack
source ../.env.localstack

# Run any Part 2 snippet
python 20_s3_read_and_write.py
```

### Run Node.js snippets against LocalStack

```bash
cd node/

# Install dependencies (one-time setup, Node 18+ required)
npm install

# Point AWS SDK at LocalStack (set in your shell before running)
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=ap-southeast-1
export AWS_ENDPOINT_URL=http://localhost:4566

# Run any Part 2 snippet
node 20_s3_read_and_write.js
```

Or load all variables at once from `.env.localstack`:

```bash
export $(grep -v '^#' .env.localstack | xargs)
```

### Inspect resources with AWS CLI

```bash
# List S3 buckets
aws --endpoint-url=http://localhost:4566 s3 ls

# List SQS queues
aws --endpoint-url=http://localhost:4566 --region ap-southeast-1 sqs list-queues

# List secrets
aws --endpoint-url=http://localhost:4566 --region ap-southeast-1 secretsmanager list-secrets
```

### Stop LocalStack

```bash
docker compose down
```

---

## Running the Tests

Use the unit tests to verify each snippet and to learn how each function works interactively.

### Python — `python/`

```bash
cd python/

# 1. Create and activate a virtual environment (one-time setup)
python3 -m venv .venv
source .venv/bin/activate        # macOS / Linux
# .venv\Scripts\activate         # Windows

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run all tests
python -m unittest test_snippets -v
```

### Node.js — `node/`

```bash
cd node/

# 1. Install dependencies (one-time setup, Node 18+ required)
npm install

# 2. Run all tests
npm test

# 3. Re-run automatically on file changes
npm run test:watch
```

