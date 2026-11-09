FROM php:8.2-fpm-alpine

# Install pre-compiled extension installer (fast, no heavy compilers!)
COPY --from=mlocati/php-extension-installer /usr/bin/install-php-extensions /usr/local/bin/

# Install PostgreSQL, Redis, and Zip extensions in 5 seconds
RUN install-php-extensions pdo_pgsql redis zip

# Install Composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY . .

EXPOSE 8000

CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
