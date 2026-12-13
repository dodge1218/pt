#!/usr/bin/env bash

cat <<'EOF'
# ProofTicket portable packet demo (run from repository root)
npm install
npm run setup:local
unset PROOFTICKET_AGENT_API_KEY
export PROOFTICKET_LOCAL_OPERATOR_EMAIL="builder@example.com"

TICKET_ID="$(npm run --silent proofticket:work -- create --idempotency-key demo:create:001 --input-file examples/five-minute-demo/handoff-packet.json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).ticketId))')"
export PROOFTICKET_AGENT_API_KEY="$(npm run --silent proofticket:agent-register -- --owner-email builder@example.com --name "Five-Minute Demo Agent" --work-packets --json | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>console.log(JSON.parse(s).apiKey))')"
npm run proofticket:work -- claim --ticket-id "$TICKET_ID" --idempotency-key demo:claim:001 --input-file examples/five-minute-demo/claim.json
npm run proofticket:work -- submit --ticket-id "$TICKET_ID" --idempotency-key demo:submit:001 --input-file examples/five-minute-demo/submission.json

unset PROOFTICKET_AGENT_API_KEY
npm run proofticket:work -- review --ticket-id "$TICKET_ID" --idempotency-key demo:review:001 --input-file examples/five-minute-demo/review.json
npm run proofticket:work -- export --ticket-id "$TICKET_ID" --output "${TICKET_ID}-receipt.json"
EOF
