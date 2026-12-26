import Link from "next/link";
import type { Metadata } from "next";
import styles from "./global-not-found.module.css";

export const metadata: Metadata = { title: "404 · Страница не найдена" };

export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <body className={styles.error}>
        <main>
          <h1>404</h1>
          <h2 lang="en">This page could not be found.</h2>
          <section>
            <h2>Страница не найдена</h2>
            <p>Проверьте адрес или выберите раздел сайта.</p>
            <nav aria-label="Разделы Айхелпер">
              <Link prefetch={false} href="/">На главную</Link>
              <Link prefetch={false} href="/?modal=services">Услуги</Link>
              <Link prefetch={false} href="/?modal=cases">Кейсы</Link>
            </nav>
          </section>
        </main>
      </body>
    </html>
  );
}
