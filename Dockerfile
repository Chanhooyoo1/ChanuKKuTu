FROM node:18

WORKDIR /app/Server/lib

COPY ./settings.json /app/settings.json
COPY ./language.json /app/language.json
COPY ./Server/lib/package*.json ./
RUN npm install

COPY ./Server/lib/ ./
RUN npm run build:server && npm run build

# 설정 파일(sub/global.json, sub/auth.json)은 이미지에 포함됩니다.
# DB/Redis/게임서버 주소는 환경변수(PG_*, REDIS_*, GAME_SERVER_HOST)로 덮어쓸 수 있습니다.
