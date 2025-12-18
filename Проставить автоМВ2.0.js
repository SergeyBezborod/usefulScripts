// Главная функция
async function main() {
  // АДРЕС СТЕНДА
  const baseUrl = "";

  // СПИСОК МАСТЕР-ЗАПИСЕЙ
  const serviceIds = [];

  // ВСЕ, ЧТО НИЖЕ - НЕ ТРОГАТЬ
  const startTime = performance.now();

  /////////////////////////////

  // СПИСОК ЗАПРОСОВ АВТОМВ2.0
  let requestIds = [];

  const attributes_of_request = [
    "objectId",
    "SettingName",
    "Request",
    "ObjectType", 
  ];

  const attributes_of_mz = [
    "name",
    "objectId",
    "ApplicantTypes",
    "RegistryObjectType",
    "adapters",
    "adapterList",
    "AdaptersRequestList",
    "UseNewSettingsMV",
    "HideRepresentative",
  ];

  const ajaxSettings = {
    contentType: "application/json",
    type: "POST",
    error: (xhr, status, error) => console.error("Error:", error),
  };

  try {
    requestIds = await fetchRequestIds();
    if (requestIds.length === 0) {
      console.warn("Список запросов пуст.");
      return;
    }

    const requests = await getData(requestIds, baseUrl, attributes_of_request);
    if (Object.keys(requests).length === 0) {
      console.warn("Запросы не содержат валидных данных.");
      return;
    }

    const services = await getData(serviceIds, baseUrl, attributes_of_mz);
    if (Object.keys(services).length === 0) {
      console.warn("Мастер-записи не содержат валидных данных.");
      return;
    }

    const processedServices = await processServicesData(services, requests);
    await updateServices(baseUrl, processedServices);
  } catch (e) {
    console.error(`Ошибка выполнения main: ${e.message}`);
  }

  const elapsedTime = (performance.now() - startTime) / 1000;
  console.log(`Время выполнения: ${elapsedTime.toFixed(2)} секунд`);
}

///////////////////////////////////////////////////////////////

// Получаем идентификаторы всех существующих на стенде запросов
async function fetchRequestIds() {
  return new Promise((resolve, reject) => {
    $.ajax({
      url: "/rest/data/entity/ext",
      type: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        entityId: "adc2565b-49b7-a88b-9b8c-138187c51edd",
        limit: 1000,
        attributes: ["deleted"],
        bindType: "entity",
        gridObjectId: "565fb311-17ef-75fa-8e03-79458ad286e0",
      }),
      success: ({ data }) => {
        const ids = data.map((element) => element.objectId || element[0]);
        resolve(ids);
      },
      error: (xhr, status, error) => {
        console.error("Ошибка загрузки requestIds:", error);
        reject(error);
      },
    });
  });
}

// Валидатор полученных данных о запросах и мастер-записях
function validateData(data, requiredAttributes) {
  const errors = [];
  for (const [id, item] of Object.entries(data)) {
    if (typeof item !== "object" || item === null) {
      errors.push(
        `ID ${id}: Данные должны быть объектом, а получен ${typeof item}`
      );
      continue;
    }
    requiredAttributes.forEach((attr) => {
      if (!item.hasOwnProperty(attr)) {
        errors.push(`ID ${id}: Отсутствует атрибут ${attr}`);
      }
    });
  }
  if (errors.length > 0) {
    console.warn("Обнаружены проблемы с данными:", errors);
  }
  return errors.length === 0;
}

// Достать одну запись (запрос автоМВ или мастер-запись услуги)
async function fetchData(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Ошибка ${response.status} для ${url}`);
    }
    return await response.json();
  } catch (err) {
    throw new Error(`Ошибка при получении данных: ${err.message}`);
  }
}

// Достать много записей (запрос автоМВ или мастер-запись услуги)
async function getData(id_list, baseUrl, requiredAttributes) {
  const result = {};
  const promises = id_list.map((id) =>
    fetchData(`${baseUrl}/rest/data/entity/${id}`)
      .then((response) => {
        result[id] = response;
      })
      .catch((err) => console.error(`Ошибка при запросе ID ${id}: ${err}`))
  );
  await Promise.all(promises);

  const isValid = validateData(result, requiredAttributes);
  if (!isValid) {
    console.warn("Некорректные данные будут исключены из обработки.");
  }

  return Object.fromEntries(
    Object.entries(result).filter(([_, item]) =>
      requiredAttributes.every((attr) => item?.hasOwnProperty(attr))
    )
  );
}

// Обновляем данные мастер-записей, чтобы после обновить ими записи на стенде
async function processServicesData(servicesData, requestsData) {
  const flObjectId = "d16bffcd-18bc-58a6-7a3d-44a7ba258c17";
  const ipObjectId = "b44cf44e-a5ab-02e5-78ed-7bcc6572a75f";
  const ulObjectId = "e7502c2d-6f25-9cba-44f8-cedc1dea4285";
  const representativeCheck = false;

  for (const [serviceId, service] of Object.entries(servicesData)) {
    for (const adapter of service.adapters || []) {
      for (const runItem of Object.values(requestsData)) {
        if (adapter === runItem.Request) {
          if (service.RegistryObjectType?.includes(runItem.ObjectType)) {
            service.AdaptersRequestList ||= [];
            service.AdaptersRequestList.push(runItem.objectId);
          }
          if (
            (runItem.ObjectType === "e690cc30-b5c9-02ec-2387-edde7ba7ee8b" &&
              [flObjectId, ipObjectId].includes(service.ApplicantTypes?.[0])) ||
            (runItem.ObjectType === "02dfad50-6823-3ebf-1768-e1936525f98d" &&
              service.ApplicantTypes?.includes(ulObjectId)) ||
            (runItem.ObjectType === "b2c8c0bd-412e-b3ae-44a6-37e37cd8ac47" &&
              service.HideRepresentative === representativeCheck)
          ) {
            service.AdaptersRequestList ||= [];
            service.AdaptersRequestList.push(runItem.objectId);
          }
        }
      }
    }
  }
  return servicesData;
}

// Обновление одной записи на стенде
async function postUpdateObject(baseUrl, service) {
  const objectId = service.objectId;
  const url = `${baseUrl}/rest/data/entity/${objectId}`;
  const payload = {
    entityId: "f1f791e3-9493-154b-2311-baeec51bfa0b",
    UseNewSettingsMV: true,
    AdaptersRequestList: service.AdaptersRequestList || [],
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      console.error(
        `Ошибка ${
          response.status
        } для objectId ${objectId}: ${await response.text()}`
      );
    } else {
      console.log(`Успешно обновлено objectId: ${objectId}`);
    }
  } catch (err) {
    console.error(`Ошибка при обновлении objectId ${objectId}: ${err.message}`);
  }
}

// Обновление всех необходимых записей на стенде
async function updateServices(baseUrl, services) {
  const promises = Object.values(services).map((service) =>
    postUpdateObject(baseUrl, service)
  );
  await Promise.all(promises);
}

// Запуск
main();