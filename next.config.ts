import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  devIndicators: false,
  images: {
    qualities: [25, 50, 75, 100],
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ihelper-seller.com",
        pathname: "/wp-content/uploads/**"
      },
      {
        protocol: "https",
        hostname: "secure.gravatar.com",
        pathname: "/avatar/**"
      }
    ]
  },
  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js"
      }
    }
  },
  output: "standalone",
  trailingSlash: false,
  serverExternalPackages: [],
  async rewrites() {
    return [
      {
        source: "/learning-portal/:path*",
        destination:
          "http://learning-portal:3000/:path*"
      },
      {
        source: "/:locale/learning-portal/:path*",
        destination:
          "http://learning-portal:3000/:path*"
      }
    ];
  },
  async headers() {
    const normalize = (policy: string) =>
      policy.replace(/\s+/g, " ").trim();

    const baseHeaders = [
      {
        key: "Strict-Transport-Security",
        value:
          "max-age=31536000; includeSubDomains; preload"
      }
    ];

    const defaultCsp = normalize(`
      default-src 'self';
      script-src 'self' 'unsafe-inline' https://trusted.cdn.com;
      style-src 'self' 'unsafe-inline' https://trusted.cdn.com;
      img-src 'self' data: https://ihelper-seller.com https://trusted.cdn.com https://secure.gravatar.com;
      font-src 'self' https://trusted.cdn.com data:;
      connect-src 'self' https://oauth.yandex.ru https://oauth.yandex.com https://login.yandex.ru;
      frame-ancestors 'none';
      object-src 'none';
      base-uri 'self';
    `);

    return [
      {
        source: "/:path*",
        headers: [
          ...baseHeaders,
          {
            key: "Content-Security-Policy",
            value: defaultCsp
          }
        ]
      }
    ];
  }
};

export default createNextIntlPlugin(
  "./src/shared/i18n/request.ts"
)(nextConfig);
