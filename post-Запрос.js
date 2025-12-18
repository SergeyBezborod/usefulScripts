const payload = {
    "locked": false,
    "start": 0,
    "max": 12
};

const requestSettings = {
    method: "POST",
    headers: {
        "Accept": "*/*",
        "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload)
}

async function postRequest(url) {
    try {
        const response = await fetch(url, requestSettings);

        if (!response.ok) {
            throw new Error(`❌ Статус ошибки: ${response.status}`);
        }

        const text = await response.text();
        console.log(`✅ Запрос выполнен успешно, ответ:`)
        return text ? JSON.parse(text) : {};
    } catch (error) {
        console.log(`%c❌ Ошибка запроса ${url}:`, 'color: red; font-weight: bold');
        console.error(error.message);
        return {};
    }
}

await postRequest('')