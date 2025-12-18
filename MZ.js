let servicesData = {
    services: []
};
(async function () {
    for (let index = 0; index < servicesData.services.length; index++) {
        console.log(
            `Импорт ${index + 1} услуги из ${servicesData.services.length}`
        );
        let element = servicesData.services[index];
        $.ajax({
            type: "POST",
            url: `${element.objectId}`,
            data: JSON.stringify(element),
            contentType: "application/json",
            success: function (response) { },
        });
    }
    console.log("Импорт завершён");
})();
