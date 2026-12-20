# Токарный Атлас ЧПУ (FANUC 0i)

Интерактивный офлайн-учебник, 2D/3D-тренажёр и цеховой справочник по токарному ЧПУ **FANUC 0i-TF Plus / 0i-TF / 0i-TD** (продольник **Sowin SZ-205E2** и классический токарный станок).

- **100% офлайн:** все уроки, 2D/3D-симуляторы, чертежи и шрифты (`Plus Jakarta Sans`, `IBM Plex Mono`) встроены прямо в приложение.
- **Адаптация под все устройства:** iPhone (с учётом выреза / Dynamic Island и нижней полосы `safe-area`), iPad, Android (включая аппаратную кнопку «Назад») и десктоп.
- **Автосборка `.IPA` и `.APK` в GitHub Actions:** каждый `push` в ветку `main` автоматически прогоняет тесты, компилирует Android `.APK`, iOS `.IPA` (для SideStore) и `web-bundle.zip` для обновлений по воздуху (OTA) и выкладывает **новый Beta-релиз** с автосписком изменений. **Старые бета-версии никогда не удаляются.**
- **Обновления по воздуху (OTA):** установленное приложение само проверяет свежий релиз на GitHub при запуске (если есть интернет) и имеет кнопку ручной проверки **«Обновления»** в шапке и внизу страницы.

---

## 1. Первый запуск в публичном GitHub

1. Создайте новый **публичный** репозиторий на GitHub (например, `tokarny-atlas`).
2. Отправьте проект в ветку `main`:
   ```bash
   git init
   git add .
   git commit -m "Первая бета-сборка Токарного Атласа ЧПУ"
   git branch -M main
   git remote add origin https://github.com/<ваш-логин>/<имя-репозитория>.git
   git push -u origin main
   ```
3. Откройте вкладку **Actions** в репозитории — автоматически запустится workflow **Build Beta (APK + IPA + OTA)** (обычно ~5–8 минут).
4. После завершения откройте вкладку **Releases** — там появится свежий **Pre-release** (`v0.1.1-beta`) с:
   - списком всех изменений с прошлой версии;
   - `tokarny-atlas-v0.1.X-beta.ipa` — для iPhone / iPad через **SideStore**;
   - `tokarny-atlas-v0.1.X-beta.apk` — для **Android**;
   - `web-bundle.zip` — архив для обновлений по воздуху (OTA);
   - `sidestore-apps.json` — лента версий для SideStore.

> **Важно:** проверьте в настройках репозитория `Settings → Actions → General → Workflow permissions`, чтобы было включено **Read and write permissions** (в workflow также явно задано `permissions: contents: write`).

---

## 2. Установка на iPhone (через SideStore)

1. Скачайте файл `tokarny-atlas-v0.1.X-beta.ipa` из последнего релиза в **GitHub Releases** на iPhone.
2. Откройте **SideStore → My Apps → `+`** и выберите скачанный `.IPA`.
3. SideStore сам подпишет приложение вашим Apple ID и установит его на экран «Домой».
4. **Дальнейшие обновления:** когда вы запушите изменения в GitHub, откройте приложение — оно само сообщит о новой версии (или нажмите иконку загрузки в шапке → **«Установить по воздуху (OTA)»**). Контент и код обновятся внутри приложения **без переустановки `.IPA`**.

---

## 3. Установка на Android

1. Скачайте `tokarny-atlas-v0.1.X-beta.apk` из **GitHub Releases** на телефон и установите его.
2. По умолчанию CI собирает готовый к установке `.APK` без настройки секретов.
3. *(Необязательно)* Если хотите подписывать Android `.APK` своим постоянным release-ключом, добавьте в `Settings → Secrets and variables → Actions` 4 секрета:
   - `ANDROID_KEYSTORE_BASE64` — файл `.jks` / `.keystore` в base64;
   - `ANDROID_KEYSTORE_PASSWORD` — пароль хранилища;
   - `ANDROID_KEY_ALIAS` — alias ключа;
   - `ANDROID_KEY_PASSWORD` — пароль ключа.

---

## 4. Локальная разработка и проверка

```bash
npm install
npm test        # модульные тесты математики, уроков и OTA-обновлятора
npm run lint    # строгая проверка TypeScript (tsc --noEmit)
npm run build   # сборка dist/
npm run dev     # локальный сервер на http://localhost:3000
```
