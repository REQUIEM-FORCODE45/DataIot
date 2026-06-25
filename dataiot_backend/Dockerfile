####################
# PRODUCTION IMAGE #
####################
FROM node:16-alpine

WORKDIR /app

RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates ttf-freefont

ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true

COPY . .
RUN npm install --only=production

EXPOSE 80

CMD ["node", "app.js"]
