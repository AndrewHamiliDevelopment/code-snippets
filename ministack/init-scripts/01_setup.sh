
set -euo pipefail

ENDPOINT="http://localhost:4566"
REGION=$AWS_DEFAULT_REGION
ACCOUNT_ID="000000000000"   # LocalStack default

AWS="aws --endpoint-url=$ENDPOINT --region=$REGION"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "==> Creating S3 buckets..."
for bucket in \
  iota-raw-landing-bucket \
  iota-config-bucket \
  iota-billing-dropzone \
  sftp-mock-bucket \
  iota-archive-bucket; do
  $AWS s3api create-bucket \
    --bucket "$bucket" \
    2>&1 | grep -v "BucketAlreadyOwnedByYou" || true
done

echo "==> Uploading sample config files to iota-config-bucket..."
FORMAT_CONFIG_FILE="$TMP_DIR/format.json"
FIELD_MAPPING_FILE="$TMP_DIR/field-mapping.json"
CHARGECODE_MAP_FILE="$TMP_DIR/chargecode-map.json"
FA_MSISDN_FILE="$TMP_DIR/fa-msisdn.json"

cat > "$FORMAT_CONFIG_FILE" <<'JSON'
{
  "file_type": "CSV",
  "delimiter": ",",
  "encoding": "utf-8",
  "fields": ["Name", "FA_No", "ChargeType", "Amount", "EffectiveDate"]
}
JSON

cat > "$FIELD_MAPPING_FILE" <<'JSON'
{
  "FA_No":         "accountNumber",
  "Amount":        "amount",
  "EffectiveDate": "effectiveDate",
  "ChargeType":    "chargeType"
}
JSON

cat > "$CHARGECODE_MAP_FILE" <<'JSON'
{
  "DATA_CHARGE": "OTC001",
  "SMS_CHARGE": "OTC002",
  "VOICE_CHARGE": "OTC003"
}
JSON

cat > "$FA_MSISDN_FILE" <<'JSON'
{
  "FA-001": "09171234567",
  "FA-002": "09181234567"
}
JSON

$AWS s3 cp "$FORMAT_CONFIG_FILE" "s3://iota-config-bucket/config/aeris/format.json" \
  --content-type application/json

$AWS s3 cp "$FIELD_MAPPING_FILE" "s3://iota-config-bucket/config/aeris/field-mapping.json" \
  --content-type application/json

$AWS s3 cp "$CHARGECODE_MAP_FILE" "s3://iota-config-bucket/config/aeris/chargecode-map.json" \
  --content-type application/json

$AWS s3 cp "$FA_MSISDN_FILE" "s3://iota-config-bucket/config/aeris/fa-msisdn.json" \
  --content-type application/json

echo "==> Creating SQS DLQ..."
$AWS sqs create-queue \
  --queue-name iota-etl-dlq \
  --attributes '{"MessageRetentionPeriod":"1209600"}' \
  2>&1 | grep -v "QueueAlreadyExists" || true

echo "==> Creating Secrets Manager secrets..."
# SFTP credentials
$AWS secretsmanager create-secret \
  --name "iota/sftp-credentials" \
  --description "AERIS SFTP credentials" \
  --secret-string '{"host":"sftp.aeris.example.com","port":22,"username":"aeris_user","password":"s3cr3t!"}' \
  2>&1 | grep -v "ResourceExistsException" || true

# MyBSS API key
$AWS secretsmanager create-secret \
  --name "iota/mybss-api-key" \
  --description "MyBSS API key" \
  --secret-string '{"api_key":"local-test-api-key-12345"}' \
  2>&1 | grep -v "ResourceExistsException" || true

echo "==> Verifying SES sender identity..."
$AWS ses verify-email-identity \
  --email-address "etl-alerts@globe.com.ph" \
  2>&1 || true

echo "==> Creating Step Functions state machine..."

STATE_MACHINE_DEF='{
  "Comment": "A Hello World example",
  "StartAt": "HelloWorld",
  "States": {
    "HelloWorld": {
      "Type": "Pass",
      "Result": "Hello, World!",
      "End": true
    }
  }
}'

$AWS stepfunctions create-state-machine \
  --name "iota-etl-hello-world" \
  --definition "$STATE_MACHINE_DEF" \
  --role-arn "arn:aws:iam::$ACCOUNT_ID:role/service-role/StepFunctions-LocalStack" \
  2>&1 | grep -v "StateMachineAlreadyExists" || true

$AWS events create-event-bus --name sftp-bus
$AWS s3api put-bucket-notification-configuration --bucket sftp-mock-bucket --notification-configuration '{"EventBridgeConfiguration": {}}'

# 1. Create a debug queue
$AWS sqs create-queue --queue-name sftp-debug-queue

# 2. Create an EventBridge rule that catches all S3 events
$AWS events put-rule --name CatchS3Events --event-pattern '{"source": ["aws.s3"]}'

# 3. Route the rule to your debug queue
$AWS events put-targets --rule CatchS3Events --targets "Id"="1","Arn"="arn:aws:sqs:$REGION:000000000000:sftp-debug-queue"



echo ""
echo "LocalStack resources ready:"
echo "  S3  : iota-raw-landing-bucket, iota-config-bucket, iota-billing-dropzone, iota-archive-bucket"
echo "  SQS : https://sqs.ap-southeast-1.localhost.localstack.cloud:4566/$ACCOUNT_ID/iota-etl-dlq"
echo "  SM  : iota/sftp-credentials, iota/mybss-api-key"
echo "  SES : etl-alerts@globe.com.ph"
echo "  SFN : iota-etl-hello-world"
echo "awslocal sqs receive-message --queue-url http://localhost:4566/000000000000/sftp-debug-queue"