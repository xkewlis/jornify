export default {
    //HTTP
    PORT: Bun.env.PORT,
    //BD
    DB_HOST: Bun.env.DB_HOST,
    DB_PORT: Bun.env.DB_PORT,
    DB_USER: Bun.env.DB_USER,
    DB_PASSWORD: Bun.env.DB_PASSWORD,
    DB_NAME: Bun.env.DB_NAME,
    //Auth
    FIREBASE_PROJECT_ID: Bun.env.FIREBASE_PROJECT_ID,
    //Feriados (feriados.io). Opcional: sin clave, /holidays responde 503 y la app sigue sin feriados.
    FERIADOS_API_KEY: Bun.env.FERIADOS_API_KEY,
}
