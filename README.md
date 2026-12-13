<div align="center">

<a href="https://217-30-10-11.sslip.io">
  <img src=".github/assets/hero.svg" alt="STASH." width="100%" />
</a>

<br />

[![Demo](https://img.shields.io/badge/demo-217--30--10--11.sslip.io-10b981?style=flat-square)](https://217-30-10-11.sslip.io)
[![Java](https://img.shields.io/badge/Java-17-18181b?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4-18181b?style=flat-square&logo=springboot&logoColor=6DB33F)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-18181b?style=flat-square&logo=postgresql&logoColor=4169E1)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18-18181b?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-3.4-18181b?style=flat-square&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-18181b?style=flat-square&logo=docker&logoColor=2496ED)](docker-compose.yaml)

</div>

**STASH.** — маркетплейс объявлений с покупкой в один клик и витринами продавцов. Написан на Spring Boot и React, поднимается тремя контейнерами за Nginx.

Демо: **[217-30-10-11.sslip.io](https://217-30-10-11.sslip.io)**

---

## Что умеет

- **Каталог и поиск** — фильтрация по городу, категории, цене, свежести (`За 24 часа`) и наличию фото; история поисковых запросов и лента недавно просмотренных товаров.
- **Объявления и фото** — загрузка до 5 снимков с выбором обложки, клиентским сжатием до `1600px` JPEG перед отправкой и полноэкранным просмотром с зумом до 4x.
- **Покупка без гонки** — оформление заказа из карточки или корзины под пессимистической блокировкой строки (`SELECT ... FOR UPDATE`), чтобы один товар нельзя было купить дважды.
- **Аккаунты и витрины** — регистрация с подтверждением по 6-значному коду на email (TTL 15 мин, cooldown 60 сек), вход по логину или почте, JWT-сессии, личный кабинет со статистикой и публичные витрины продавцов.
- **Корзина, избранное, сравнение** — боковые шторки корзины и избранного, таблица сравнения до 4 товаров и адаптивная мобильная версия со свайпом галереи.

---

## Архитектура

<img src=".github/assets/arch-flow.svg" alt="Архитектура STASH." width="100%" />

Nginx принимает весь входящий трафик на `:80`, отдаёт собранную статику React с `gzip` и проксирует `/api/*` на Spring Boot (`:8080`). Изображения хранятся в PostgreSQL и отдаются через `/api/images/{id}` с заголовком `Cache-Control: public, max-age=2592000`.

---

## Стек

| Часть | Технологии |
| :--- | :--- |
| Backend | Java 17, Spring Boot 3.4.0 (Web, Data JPA, Security, Validation, Mail), JJWT 0.12.6, BCrypt |
| Database | PostgreSQL 16 (`postgres:16-alpine`) |
| Frontend | React 18.3, Vite 8.3, Tailwind CSS 3.4, Axios, Lucide React |
| Deploy | Docker Compose, Nginx (`nginx:alpine`), multi-stage сборки |
| Tests | JUnit 5, Spring Security Test, MockMvc (16 тестовых классов), ESLint |

---

## Запуск

Создайте `.env` в корне репозитория и запустите контейнеры:

```bash
git clone https://github.com/vadimjuggc/marketplace.git
cd marketplace
```

```env
DB_NAME=marketplace
DB_USERNAME=marketplace_user
DB_PASSWORD=change_me_strong_password
JWT_SECRET=replace_with_at_least_32_bytes_random_secret

MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=no-reply@stash.local
```

```bash
docker compose up -d --build
```

После запуска интерфейс и API доступны на `http://localhost` (PostgreSQL проброшен на `5433`).

## CI/CD

GitHub Actions запускает тесты Java 17 с отдельной базой PostgreSQL и проверяет сборку React на каждый push и pull request в `master`. После успешных проверок push в `master` может автоматически обновлять VPS.

### Подключение существующего VPS

1. Создайте на своём компьютере отдельную пару ключей для GitHub Actions. Оставьте парольную фразу пустой для автоматического входа.

   ```bash
   ssh-keygen -t ed25519 -C marketplace-actions -f ~/.ssh/marketplace_actions
   ```

2. После публикации workflow обновите репозиторий на VPS и установите сценарий деплоя от имени `root`. Сценарий берёт путь, имя проекта и список Compose-файлов у контейнера `marketplace-frontend`.

   ```bash
   cd ~/marketplace
   git pull --ff-only origin master
   install -o root -g root -m 0755 .github/deploy-marketplace.sh /usr/local/sbin/deploy-marketplace
   install -d -m 0700 /root/.ssh
   touch /root/.ssh/authorized_keys
   chmod 600 /root/.ssh/authorized_keys
   ```

   Добавьте в `/root/.ssh/authorized_keys` отдельную строку с префиксом ниже и **полным содержимым** локального файла `marketplace_actions.pub` после пробела. Для этого ключа SSH запускает только сценарий деплоя.

   ```text
   restrict,command="/usr/local/sbin/deploy-marketplace" ssh-ed25519 AAAA... marketplace-actions
   ```

3. В GitHub откройте **Settings → Secrets and variables → Actions** и добавьте секреты.

   | Секрет | Значение |
   |---|---|
   | `VPS_HOST` | IP-адрес или доменное имя VPS без пользователя и порта |
   | `VPS_SSH_PRIVATE_KEY` | Содержимое локального файла `marketplace_actions` без расширения |
   | `VPS_KNOWN_HOSTS` | Строка с адресом VPS и публичным ключом хоста из доверенной SSH-сессии |

   Получите строку для `VPS_KNOWN_HOSTS` в уже открытой сессии на VPS, подставив тот же адрес, что в `VPS_HOST`.

   ```bash
   printf '%s %s\n' 'VPS_IP_ИЛИ_ДОМЕН' "$(cat /etc/ssh/ssh_host_ed25519_key.pub)"
   ```

   Если SSH работает на порту, отличном от 22, используйте в этой строке формат `[VPS_IP_ИЛИ_ДОМЕН]:2222` и добавьте переменную `VPS_SSH_PORT` со своим портом.

4. В разделе **Variables** добавьте `DEPLOY_ENABLED` со значением `true`. Первый запуск можно сделать вручную в **Actions → CI/CD → Run workflow**, выбрав `master`.

Деплой проверяет, что протестированный коммит всё ещё последний в `origin/master`, пересобирает `app` и `frontend` с действующей конфигурацией Compose и проверяет доступность API на опубликованном порту фронтенда.

<details>
<summary>Локальный запуск без Docker и прогон тестов</summary>

```bash
# 1. Только база данных
docker compose up -d db

# 2. Backend (:8080)
./mvnw spring-boot:run

# 3. Frontend (:5173)
cd marketplace-ui && npm ci && npm run dev
```

```bash
# Тесты бэкенда
./mvnw test

# Линтер и сборка фронта
cd marketplace-ui && npm run lint && npm run build
```

</details>

<details>
<summary>Эндпоинты REST API</summary>

Приватные маршруты принимают `Authorization: Bearer <token>`. Публичные: `/api/auth/**`, `GET /api/products/**`, `GET /api/images/**`.

| Метод | Путь | Доступ | Назначение |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register/send-code` | Public | Отправка кода подтверждения на email |
| `POST` | `/api/auth/register` | Public | Проверка кода и регистрация |
| `POST` | `/api/auth/login` | Public | Авторизация по email или никнейму |
| `GET` | `/api/products?keyword=&city=` | Public | Список объявлений и поиск |
| `GET` | `/api/products/{id}` | Public | Карточка товара |
| `POST` | `/api/products` | Auth | Создание объявления (`multipart/form-data`, до 5 фото) |
| `GET` | `/api/products/my` | Auth | Объявления текущего пользователя |
| `DELETE` | `/api/products/{id}` | Auth | Удаление своего объявления |
| `POST` | `/api/orders` | Auth | Покупка товара (`{ "productId": 1 }`) |
| `GET` | `/api/orders/my` | Auth | Заказы пользователя |
| `GET` | `/api/images/{id}` | Public | Изображение товара (`max-age=30d`) |
| `GET` | `/api/users/{nickName}` | Auth | Профиль и витрина продавца |

</details>

<details>
<summary>Переменные окружения</summary>

| Переменная | По умолчанию | Описание |
| :--- | :--- | :--- |
| `DB_NAME` | — | Имя БД в `docker-compose.yaml` |
| `DB_URL` | `jdbc:postgresql://localhost:5432/marketplace` | JDBC URL для Spring Boot |
| `DB_USERNAME` | `marketplace_user` | Пользователь PostgreSQL |
| `DB_PASSWORD` | `StrongPassword123!` | Пароль PostgreSQL |
| `JWT_SECRET` | — | Секрет для подписи JWT (HS256) |
| `MAIL_HOST` | `smtp.gmail.com` | SMTP-сервер |
| `MAIL_PORT` | `587` | Порт SMTP (STARTTLS) |
| `MAIL_USERNAME` | — | Логин SMTP |
| `MAIL_PASSWORD` | — | Пароль / App Password SMTP |
| `MAIL_FROM` | `no-reply@stash.local` | Адрес отправителя |
| `CORS_ALLOWED_ORIGIN_PATTERNS` | `*` | Разрешённые origin-паттерны |

</details>
