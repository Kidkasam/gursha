FROM dunglas/frankenphp:1-php8.2-alpine

# Install curl for container healthchecks
RUN apk add --no-cache curl

# Install PostgreSQL, Redis, Zip, BCMath, PCNTL, and OPcache extensions
RUN install-php-extensions pdo_pgsql redis zip bcmath pcntl opcache

# Configure production OPcache
RUN { \
    echo 'opcache.enable=1'; \
    echo 'opcache.enable_cli=0'; \
    echo 'opcache.memory_consumption=256'; \
    echo 'opcache.interned_strings_buffer=16'; \
    echo 'opcache.max_accelerated_files=20000'; \
    echo 'opcache.validate_timestamps=0'; \
    echo 'opcache.save_comments=1'; \
    echo 'opcache.fast_shutdown=1'; \
} > /usr/local/etc/php/conf.d/opcache-recommended.ini

# Support 50MB+ campaign video uploads in FrankenPHP / PHP
RUN { \
    echo 'upload_max_filesize=64M'; \
    echo 'post_max_size=64M'; \
    echo 'max_execution_time=120'; \
} > /usr/local/etc/php/conf.d/php-uploads.ini

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Install PHP dependencies first to maximize layer caching
COPY composer.json composer.lock ./
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install \
    --no-dev \
    --no-scripts \
    --prefer-dist \
    --no-interaction

# Copy Caddyfile configuration
COPY Caddyfile /etc/caddy/Caddyfile

# Copy application code
COPY . .

# Generate optimized autoloader/package manifest and set permissions for www-data
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache /data/caddy /config/caddy \
    && COMPOSER_ALLOW_SUPERUSER=1 composer dump-autoload --no-dev --optimize --no-interaction \
    && chown -R www-data:www-data /var/www/html /data/caddy /config/caddy \
    && chmod -R 775 storage bootstrap/cache

USER www-data

EXPOSE 8000

CMD ["frankenphp", "run", "--config", "/etc/caddy/Caddyfile"]
