#!/usr/bin/env bash
set -e

mysql -u"root" -p"$MYSQL_PASSWORD" <<-EOSQL
    ALTER USER '${MYSQL_USER}' IDENTIFIED WITH mysql_native_password BY '$MYSQL_PASSWORD';
    FLUSH PRIVILEGES;
EOSQL
