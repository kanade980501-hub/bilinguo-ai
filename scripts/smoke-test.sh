#!/usr/bin/env sh
set -eu

api_base_url="${API_BASE_URL:-http://127.0.0.1:8000/api/v1}"

echo "Checking service health..."
curl --fail --silent --show-error "${api_base_url}/health"
echo

echo "Generating and persisting a B1 lesson with local Ollama..."
curl --fail --silent --show-error \
  --request POST \
  --header "Content-Type: application/json" \
  --data '{"topic":"present perfect for life experiences","cefr_level":"B1","display_mode":"bilingual"}' \
  "${api_base_url}/lessons/generate"
echo
