<div align="center">

<a href="https://217-30-10-11.sslip.io">
  <img src=".github/assets/banner.svg" alt="STASH. — локальный маркетплейс" width="100%" />
</a>

<br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-217--30--10--11.sslip.io-10b981?style=for-the-badge&labelColor=0f0f13)](https://217-30-10-11.sslip.io)
[![Java](https://img.shields.io/badge/Java-17-18181b?style=for-the-badge&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.4.0-18181b?style=for-the-badge&logo=springboot&logoColor=6DB33F)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-18181b?style=for-the-badge&logo=postgresql&logoColor=4169E1)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18.3-18181b?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3-18181b?style=for-the-badge&logo=vite&logoColor=646CFF)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-18181b?style=for-the-badge&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker_Compose-Nginx-18181b?style=for-the-badge&logo=docker&logoColor=2496ED)](docker-compose.yaml)

<p>
  <a href="#возможности">Возможности</a> ·
  <a href="#архитектура">Архитектура</a> ·
  <a href="#стек">Стек</a> ·
  <a href="#быстрый-старт">Быстрый старт</a> ·
  <a href="#rest-api">REST API</a> ·
  <a href="#тесты-и-проверки">Тесты</a>
</p>

</div>

---

**STASH.** — локальная доска объявлений и маркетплейс с прямыми покупками в один клик, витринами продавцов и проверкой аккаунтов по email. Фронтенд собран на React + Vite + Tailwind, бэкенд — на Spring Boot 3.4 с stateless JWT-авторизацией и PostgreSQL, всё упаковано в три Docker-контейнера за Nginx.

---

## Возможности

<table>
  <tr>
    <th align="left" width="50%">Для пользователей</th>
    <th align="left" width="50%">Под капотом</th>
  </tr>
  <tr>
    <td valign="top">
      <ul>
        <li><strong>Каталог и фильтры</strong> — поиск по названию с историей запросов, фильтр по городу, категориям, диапазону цен, отметке «За 24 часа» и наличию фото.</li>
        <li><strong>Витрина карточки и зум</strong> — свайп/стрелки галереи, лайтбокс с масштабированием до 4x и панорамированием, блок похожих объявлений.</li>
        <li><strong>Сравнение, корзина, избранное</strong> — сравнение до 4 товаров в таблице, боковые шторки корзины и избранного, лента «Вы недавно смотрели».</li>
        <li><strong>Личный кабинет и витрины</strong> — профиль продавца по никнейму, учёт активных/проданных объявлений, выручка и история заказов.</li>
        <li><strong>Мобильная версия</strong> — адаптивная сетка и список, свайп-галерея, крупные элементы управления без автозума на iOS.</li>
      </ul>
    </td>
    <td valign="top">
      <ul>
        <li><strong>OTP-регистрация по email</strong> — 6-значный код с TTL 15 минут, таймаутом повторной отправки 60 сек и лимитом 5 попыток; вход по email или никнейму.</li>
        <li><strong>Защита от двойной покупки</strong> — пессимистическая блокировка <code>SELECT ... FOR UPDATE</code> внутри транзакции оформления заказа + запрет покупки своего лота.</li>
        <li><strong>Оптимизация медиа</strong> — клиентское сжатие фото до <code>1600px</code> JPEG перед отправкой (до 5 снимков, лимит запроса 25 MB) и кэш отдачи <code>Cache-Control: max-age=30d</code>.</li>
        <li><strong>Stateless JWT + BCrypt</strong> — фильтр <code>JwtAuthenticationFilter</code>, хэширование паролей BCrypt, CORS и единая обработка ошибок.</li>
        <li><strong>SPA-роутинг и прокси</strong> — Nginx раздаёт статику с <code>gzip</code> и проксирует <code>/api/</code> на Spring Boot.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Архитектура

```mermaid
flowchart LR
    Client["Браузер / Mobile"] -->|"HTTP / HTTPS :80"| Nginx["Nginx (marketplace-frontend)"]
    Nginx -->|"Статика SPA (gzip)"| Dist["React + Vite Bundle"]
    Nginx -->|"Proxy /api/* (до 25 MB)"| App["Spring Boot 3.4 :8080 (marketplace-app)"]
    App -->|"Spring Security + JJWT"| Controllers["REST Controllers"]
    Controllers -->|"JPA / Hibernate"| DB[("PostgreSQL 16 (marketplace-db)")]
    Controllers -->|"Spring Mail (OTP)"| SMTP["SMTP Server"]
```

Оформление заказа выполняется атомарно: база блокирует строку товара до завершения транзакции, поэтому два покупателя не смогут зарезервировать один и тот же товар одновременно.

```mermaid
sequenceDiagram
    actor Buyer as Покупатель
    participant API as OrderController
    participant Svc as OrderService (@Transactional)
    participant DB as PostgreSQL

    Buyer->>API: POST /api/orders { productId } (Bearer JWT)
    API->>Svc: createOrder(request, userId)
    Svc->>DB: SELECT * FROM products WHERE id = ? FOR UPDATE
    DB-->>Svc: Product (sold = false, seller != buyer)
    Svc->>DB: UPDATE products SET sold = true
    Svc->>DB: INSERT INTO orders (status = CREATED)
    Svc-->>API: 201 Created (OrderResponse)
    API-->>Buyer: Заказ оформлен
```

---

## Стек

| Слой | Технологии |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 3.4.0 (`web`, `data-jpa`, `security`, `validation`, `mail`), JJWT 0.12.6 |
| **Database** | PostgreSQL 16 (`postgres:16-alpine`), Hibernate / Spring Data JPA |
| **Frontend** | React 18.3.1, Vite 8.3.6, Tailwind CSS 3.4.19, Axios 1.22, Lucide React |
| **Infra** | Docker Compose, multi-stage Dockerfiles (`maven:3.9` / `temurin:17-jre-alpine`, `node:20-alpine` / `nginx:alpine`) |
| **Tests** | JUnit 5, Spring Security Test, MockMvc (`16` тестовых классов), ESLint 10 |

---

## Быстрый старт

### Запуск в Docker (рекомендуется)

1. Клонируйте репозиторий и создайте файл `.env` в корне проекта:

```bash
git clone https://github.com/vadimjuggc/marketplace.git
cd marketplace
```

```env
DB_NAME=marketplace
DB_USERNAME=marketplace_user
DB_PASSWORD=change_me_strong_password
JWT_SECRET=replace_with_at_least_32_bytes_random_base64_secret

# Почта для кодов подтверждения (опционально для локальной разработки)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=
MAIL_PASSWORD=
MAIL_FROM=no-reply@stash.local
```

> [!NOTE]
> Для `JWT_SECRET` используйте длинный случайный ключ (минимум 256 бит / 32+ символа для HS256). В `docker-compose.yaml` Postgres проброшен на порт `5433:5432`, а фронтенд с API-прокси доступен на порту `80`.

2. Поднимите все сервисы:

```bash
docker compose up -d --build
```

После сборки приложение будет доступно на `http://localhost` (API — через `http://localhost/api`).

---

### Локальная разработка (без Docker для app/ui)

<details>
<summary>Запуск PostgreSQL, Spring Boot и Vite по отдельности</summary>

1. Поднимите только базу данных и пропишите параметры в `.env` (Spring Boot подхватит его через `optional:file:.env[.properties]`):

```bash
docker compose up -d db
```

2. Запустите бэкенд (порт `8080`):

```bash
# Linux / macOS
./mvnw spring-boot:run

# Windows PowerShell
.\mvnw.cmd spring-boot:run
```

3. В отдельном терминале запустите фронтенд (`http://localhost:5173`):

```bash
cd marketplace-ui
npm ci
npm run dev
```

</details>

---

## REST API

Все приватные маршруты требуют заголовок `Authorization: Bearer <token>`. Публичными остаются `/api/auth/**`, `GET /api/products/**` и `GET /api/images/**`.

<details>
<summary>Полная таблица эндпоинтов (Auth, Products, Orders, Images, Users)</summary>

| Группа | Метод | Путь | Доступ | Описание |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register/send-code` | Public | Отправка 6-значного OTP-кода на email |
| **Auth** | `POST` | `/api/auth/register` | Public | Проверка кода и создание пользователя |
| **Auth** | `POST` | `/api/auth/login` | Public | Вход по email или никнейму, выдача JWT |
| **Products** | `GET` | `/api/products?keyword=&city=` | Public | Список товаров с поиском и фильтром по городу |
| **Products** | `GET` | `/api/products/{id}` | Public | Детальная карточка объявления |
| **Products** | `POST` | `/api/products` | Auth | Создание объявления (`multipart/form-data`, до 5 фото) |
| **Products** | `GET` | `/api/products/my` | Auth | Объявления текущего пользователя |
| **Products** | `DELETE` | `/api/products/{id}` | Auth | Удаление собственного объявления |
| **Orders** | `POST` | `/api/orders` | Auth | Покупка товара (`{ "productId": 1 }`) |
| **Orders** | `GET` | `/api/orders/my` | Auth | История покупок текущего пользователя |
| **Images** | `GET` | `/api/images/{id}` | Public | Отдача изображения (`Cache-Control: 30d`) |
| **Users** | `GET` | `/api/users/{nickName}` | Auth | Публичный профиль и витрина продавца |

</details>

<details>
<summary>Переменные окружения и настройки приложения</summary>

| Переменная | По умолчанию | Назначение |
| :--- | :--- | :--- |
| `DB_NAME` | — | Имя базы PostgreSQL (для `docker-compose.yaml`) |
| `DB_URL` | `jdbc:postgresql://localhost:5432/marketplace` | JDBC URL для Spring Boot |
| `DB_USERNAME` | `marketplace_user` | Пользователь БД |
| `DB_PASSWORD` | `StrongPassword123!` | Пароль БД |
| `JWT_SECRET` | — | Секрет подписи JWT (обязателен) |
| `MAIL_HOST` | `smtp.gmail.com` | SMTP-хост для отправки OTP-кодов |
| `MAIL_PORT` | `587` | Порт SMTP (STARTTLS) |
| `MAIL_USERNAME` | — | Логин SMTP |
| `MAIL_PASSWORD` | — | Пароль / App Password SMTP |
| `MAIL_FROM` | `no-reply@stash.local` | Адрес отправителя |
| `CORS_ALLOWED_ORIGIN_PATTERNS` | `*` | Разрешённые origin-паттерны для CORS |

</details>

---

## Тесты и проверки

```bash
# Backend (JUnit 5 + MockMvc, 16 тестовых классов)
./mvnw test

# Frontend (ESLint + Production Build)
cd marketplace-ui
npm run lint && npm run build
```

<details>
<summary>Структура репозитория</summary>

```text
marketplace/
├── .github/assets/
│   └── banner.svg
├── src/
│   ├── main/java/com/example/marketplace/
│   │   ├── config/          # SecurityConfig (JWT, CORS, BCrypt)
│   │   ├── controller/      # Auth, Product, Order, Image, User
│   │   ├── dto/             # Запросы и ответы API
│   │   ├── entity/          # User, Product, Order, Image, EmailVerification
│   │   ├── exception/       # GlobalExceptionHandler и доменные исключения
│   │   ├── mapper/          # ProductMapper
│   │   ├── repository/      # Spring Data JPA репозитории
│   │   ├── security/        # JwtService, JwtAuthenticationFilter
│   │   └── service/         # Бизнес-логика и транзакции
│   └── test/java/com/example/marketplace/
│       └── ...              # Тесты контроллеров, сервисов, репозиториев и JWT
├── marketplace-ui/
│   ├── src/
│   │   ├── api/             # Axios instance и endpoints
│   │   ├── components/      # Карточки, модалки, корзина, профиль, лайтбокс
│   │   ├── context/         # Auth, Cart, Favorites, Toast провайдеры
│   │   ├── hooks/           # Хуки состояния и анимаций
│   │   └── utils/           # Форматирование и клиентское сжатие фото
│   ├── Dockerfile
│   └── nginx.conf
├── Dockerfile
├── docker-compose.yaml
└── pom.xml
```

</details>
