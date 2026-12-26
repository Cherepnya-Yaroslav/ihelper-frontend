# Айхелпер · Фронтенд

Фронтенд сайта на Next.js 15, React 19 и TypeScript. Для локального запуска подойдёт Node.js 22 с npm.

## Запуск демоверсии

```sh
git clone https://github.com/Cherepnya-Yaroslav/ihelper-frontend.git
cd ihelper-frontend
npm ci
NEXT_PUBLIC_IHELPER_DEMO=1 npm run dev
```

Откройте [главную](http://localhost:3000) или [отзывы](http://localhost:3000/?modal=reviews). В деморежиме сайт использует локальные материалы, а форма заявки проверяет поля без отправки данных.

## Проверки

```sh
npm test -- --runInBand
npm run lint -- src next.config.ts
npx tsc --noEmit --incremental false
NEXT_PUBLIC_IHELPER_DEMO=1 npm run build
```

Для публикации демо задайте `NEXT_PUBLIC_IHELPER_DEMO=1` и `NEXT_PUBLIC_SITE_URL` с адресом сайта до сборки и при запуске. Реальные интеграции требуют отдельной настройки окружения.

В каталоге `wordpress/` лежат только два файла для тестов совместимости фильтров с редактором новостей. Установка WordPress для запуска демо не требуется.
