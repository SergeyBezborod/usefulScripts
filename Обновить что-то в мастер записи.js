const url = ``;
const payload = {};
try {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        console.error(
            `Ошибка при обновлении`
        );
    } else {
        console.log(`Успешно обновлено`);
    }
} catch (err) {
    console.error(`Ошибка при обновлении: ${err.message}`);
}