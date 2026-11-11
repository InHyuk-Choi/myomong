# 브라우저(Chromium)와 필요한 라이브러리가 모두 들어있는 공식 Playwright 이미지
FROM mcr.microsoft.com/playwright:v1.48.2-jammy

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

CMD ["node", "worker.js"]
