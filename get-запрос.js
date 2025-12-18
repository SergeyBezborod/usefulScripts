async function getRequest(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`❌ Статус ошибки: ${response.status}`);
        }
        const data = await response.json();
        console.log(`✅ Запрос выполнен успешно, результат:`)
        return data;
    } catch (error) {
        console.error('❌ Запрос выполнен с ошибкой:', error);
        throw error;
    }
}

await getRequest('');