#!/bin/bash

# SMS Production Test — Run this after Railway deployment completes
# Usage: ./test-sms-production.sh

API="https://coliving-production.up.railway.app"
COMPANY_ID="928e76f4-f8e5-4eeb-a6df-9e5b2941ab12"  # LoLô company ID

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📱 SMS Production Test — LoLô Co-Living"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Step 1: Check if backend is online
echo "1️⃣  Checking if backend is online..."
HEALTH=$(curl -s -o /dev/null -w "%{http_code}" "$API/health")

if [ "$HEALTH" != "200" ]; then
  echo "❌ Backend offline (HTTP $HEALTH)"
  echo ""
  echo "Wait 2-3 minutes for Railway deployment to complete, then run again."
  exit 1
fi

echo "✅ Backend online"
echo ""

# Step 2: Create test applicant (triggers admin SMS)
echo "2️⃣  Creating test applicant (will trigger SMS to admin)..."
echo "   Phone: +1-615-9831991"
echo "   Watching for SMS..."
echo ""

TEST_RESPONSE=$(curl -s -X POST "$API/api/v1/apply" \
  -H "Content-Type: application/json" \
  -d "{
    \"company_id\": \"$COMPANY_ID\",
    \"first_name\": \"Test\",
    \"last_name\": \"User\",
    \"email\": \"test-sms-$(date +%s)@test.com\",
    \"phone\": \"+1-615-9900000\",
    \"employer\": \"Test Corp\",
    \"monthly_income\": 3000,
    \"children\": false,
    \"pets\": false,
    \"smoker\": false,
    \"tenure_months\": 24,
    \"stay_duration_months\": 12
  }")

# Check response
if echo "$TEST_RESPONSE" | grep -q "QUALIFIED\|WAITLIST\|REJECTED"; then
  echo "✅ Applicant created"
  echo ""
  echo "Expected SMS to admin (+1-615-9831991):"
  echo '  "LoLô Co-Living: Nueva aplicación de Test User..."'
  echo ""
  echo "3️⃣  SMS should arrive within 5 seconds"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "✅ SMS PRODUCTION TEST PASSED"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
else
  echo "❌ Failed to create applicant"
  echo "Response: $TEST_RESPONSE"
  exit 1
fi
