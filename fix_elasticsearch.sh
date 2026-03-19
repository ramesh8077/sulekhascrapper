#!/bin/bash
# fix_elasticsearch.sh

set -e

echo "============================================================"
echo " Fixing Elasticsearch Configuration for Native Setup"
echo "============================================================"

# Backup the original configuration if it exists
if [ -f /etc/elasticsearch/elasticsearch.yml ]; then
    sudo cp /etc/elasticsearch/elasticsearch.yml /etc/elasticsearch/elasticsearch.yml.bak2 || true
fi

# We will use a clean configuration approach to avoid messy sed replacements
echo "Generating fixed configuration..."
sudo cat << 'EOF' > /tmp/elasticsearch.yml.tmp
# ======================== Elasticsearch Configuration =========================
# 
# Allow external connections on all local network interfaces
network.host: 0.0.0.0

# Set single node discovery to prevent bootstrap check failures when network.host is not localhost
discovery.type: single-node

# Listen on port 9200
http.port: 9200

# Security disabled for local development without SSL
xpack.security.enabled: false
xpack.security.http.ssl.enabled: false
xpack.security.transport.ssl.enabled: false
EOF

# Move the fixed configuration into place
sudo cp /tmp/elasticsearch.yml.tmp /etc/elasticsearch/elasticsearch.yml

echo "Restarting Elasticsearch..."
sudo systemctl daemon-reload
sudo systemctl enable elasticsearch.service
sudo systemctl restart elasticsearch.service

# Check status
if sudo systemctl is-active --quiet elasticsearch; then
    echo "============================================================"
    echo " ✅ Elasticsearch is now RUNNING natively!"
    echo " You can test it in a few seconds by running:"
    echo " curl http://localhost:9200  or  curl http://192.168.1.151:9200"
    echo "============================================================"
else
    echo "============================================================"
    echo " ❌ Elasticsearch failed to start. Let's check the logs:"
    sudo journalctl -u elasticsearch -n 20 --no-pager
    echo "============================================================"
fi
