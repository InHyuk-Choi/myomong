import './globals.css';

export const metadata = {
  title: process.env.NEXT_PUBLIC_STREAMER_NAME || '업보시트',
  description: '스트리머 업보 기록을 팬과 함께 확인하는 페이지',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
