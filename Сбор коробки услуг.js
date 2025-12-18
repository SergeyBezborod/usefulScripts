// Функция сбора данных о мастер-записях
async function getServicesData(serviceIdList) {
    let result = {
        services: [],
        formForExport: []
    };

    let attrForImport = [
        "AddingRegistryEntriesProcessForm",
        "adapterList",
        "adapters",
        "AdaptersRequestList",
        "ApplicantTypes",
        "BillFor",
        "code",
        "codeFRGUForELK",
        "CreateOrderELK",
        "CustomRegistry",
        "DescriptionProcess",
        "EditingRegistryEntriesProcessForm",
        "entityId",
        "FormatServiceResult",
        "GisFixAmount",
        "gisKBK",
        "HideRepresentative",
        "HubProcedureSetting",
        "identifier",
        "InputChannels",
        "IsConditionMapping",
        "IsPaid",
        "IsServiceHub",
        "linkedForm",
        "mapping",
        "MappingConditions",
        "mfcFormId",
        "name",
        "NormalTerm",
        "ObjectMappingSettings",
        "objectId",
        "PaymentInfo",
        "RegistryCreateSettings",
        "RegistryEntryCustomForm",
        "RegistryEntryCustomTempForm",
        "RegistryObjectType",
        "rpeuFormId",
        "ServiceSettings",
        "shortName",
        "TypeService",
        "UseNewSettingsMV",
        "ValidationSettings",
        "WorkDaysType"
    ];
        
    const servicePromises = serviceIdList.map(async element => {
        const response = await $.get(`rest/data/entity/${element}`);
        const serviceData = {};
        for (const attr of attrForImport) {
            serviceData[attr] = response[attr];
            if (["linkedForm", "rpeuFormId", "mfcFormId", "AddingRegistryEntriesProcessForm", "EditingRegistryEntriesProcessForm", "RegistryEntryCustomForm",
                "RegistryEntryCustomTempForm"].includes(attr) && response[attr]) {
                const form = await $.get(`rest/form/${response[attr]}`);
                result.formForExport.push(form.title);
                if (attr === "linkedForm") {
                    const formElements = form.elements;
                    const commonSubformElement = formElements[3];
                    if (commonSubformElement.properties.connectForm) {
                        const subForm = await $.get(`rest/form/${commonSubformElement.properties.connectForm}`);
                        result.formForExport.push(subForm.title);
                    }
                }
            }
        }
        result.services.push(serviceData);
    });
    await Promise.all(servicePromises);
    return result;
}

// Функция, ожидающаяя выполнение клика по нужному элементу
function waitForElement(selector, timeout = 2000) {
    return new Promise((resolve, reject) => {
        const startTime = Date.now();
        const checkElement = () => {
            const element = document.querySelector(selector);
            if (element) {
                resolve(element);
            } else if (Date.now() - startTime >= timeout) { 
                reject(new Error(`Элемент ${selector} не найден. Истекло время ожидания`));
            } else {
                setTimeout(checkElement, 100);
            }
        };
        checkElement();
    });
}
        
async function clickElement(selector) {
    (await waitForElement(selector))?.click?.();
}
        
// Функция для выделения нужных пакетов
async function clickElementsInArray(array) {
    for (const item of array) {
        const anchors = Array.from(document.querySelectorAll('a'));
        for (const HandleFormClick of anchors) {
            if (HandleFormClick.textContent.trim() === item) {
                const parentNode = HandleFormClick.closest('.jstree-node');
                if (parentNode) {
                    await waitForElement('.jstree-icon.jstree-checkbox');
                    const checkbox = parentNode.querySelector('.jstree-icon.jstree-checkbox');
                    if (checkbox) checkbox.click();
                }
                break;
            }
        }
    }
}

// Функция для раскрытия списков дерева
async function clickByText(text) {
    const nodes = Array.from(document.querySelectorAll('.jstree-anchor'));
    for (const node of nodes) {
        if (node.textContent.trim() === text) {
            const toggleIcon = node.parentElement.querySelector('.jstree-icon.jstree-ocl');
            if (toggleIcon) {
                toggleIcon.click();
                return;
            } else {
                console.warn(`Узел "${text}" найден, но иконка раскрытия не найдена.`);
                return;
            }
        }
    }
    console.error(`Узел с текстом "${text}" не найден.`);
}
        
        
(async function () {
    var time = performance.now();
    // Место для списка мастер-записей
    const servicesId = [
        ""
    ];
    console.log(`%c🔄 ВСЁ НОРМАЛЬНО, ДОСТАЮ ДАННЫЕ ПО УСЛУГАМ. НУЖНО ПОДОЖДАТЬ!`, 'color: green; font-weight: bold');
    let services = await getServicesData(servicesId);
    console.log(`%c✅ ВОТ СКРИПТ ДЛЯ ОБНОВЛЕНИЯ ИЛИ ГЕНЕРАЦИИ МЗ НА ПРОДЕ:`, 'color: green; font-weight: bold');
    console.log('(async function() { const servicesData = ' + JSON.stringify(services.services) + '; try { console.log(`%c🔄 ИМПОРТ ${servicesData.length} УСЛУГ...`, `color: orange; font-weight: bold`); for (let index = 0; index < servicesData.length; index++) { const element = servicesData[index]; console.log(`%c🔄 [${index+1}/${servicesData.length}] Импорт услуги "${element.name}" (ID: ${element.objectId})...`, `color: green; font-weight: bold`); await $.ajax({ type: "POST", url: `rest/data/entity/${element.objectId}`, data: JSON.stringify(element), contentType: "application/json" }); await new Promise(resolve => setTimeout(resolve, 100)); } console.log(`%c✅ ИМПОРТ ЗАВЕРШЁН`, `color: orange; font-weight: bold`); } catch (error) { console.log(`%c❌ ОШИБКА ПРИ ИМПОРТЕ:`, `color: red; font-weight: bold`); console.error(error); } })();')
    console.log(`%c🔄 ВСЕ НОРМАЛЬНО, ОТМЕЧАЮ НУЖНЫЕ ПАКЕТЫ. НУЖНО ПОДОЖДАТЬ!`, 'color: green; font-weight: bold');
    
    const parent_tree_items = [
        "Формы", 
        "Данные"
    ]
    const child_tree_items = [
        "Adapters",
        "AutoService",
        "AutoValidations",
        "Dictionaries",
        "MainObjectModel",
        "Main",
        "Services",
        "UserMetadata"
    ]       
        
    const servicesArray = [
        "HubProcedureSetting",
        "ProvidingResultMethod",
        "RegistryCreateSettings",
        "serviceTypeSetting"
    ];
    const dictionariesArray = [
        "RegistrySubProcess",
        "StatusStartProcessWritingRegistry",
        "TemplateConfirmRegistry"
    ];
    const mainObjectModelArray = [
        "DocumentObject",
        "ObjectType",
        "TransportVehicleObject",
        "OrganizationObject",
        "BuildingObject",
        "TransportObject",
        "HuntingPermissionObject",
        "PersonObject",
        "HuntingResourceObject",
        "ExtractedHuntingResourceObject",
        "LandPlotObject",
        "RoomObject",
        "RouteObject",
        "CapitalConstructionObject",
        "EducationObject",
        "GreenAreasObject",
        "AdvertisingConstructionObject",
        "SportObject",
        "SEZObject",
        "ForestPlotObject",
        "PersonV2Object",
        "TransportVehicleV2Object",
        "ObjectMappingSettings",
        "SportV2Object",
        "UniversalObject"
    ];
    const autoServicesArray = [
        "AutoServiceSettings",
        "ActionSettings",
        "CascadeActionSettings",
        "Operation"
    ];
    const userMetadataArray = [
        "MappingCondition",
        "MappingPreset"
    ];
    const adaptersArray = [
        "RequestSettings"
    ];
    const mainArray = [
        "GlobalVariables"
    ];
    const validationsArray = [
        "ValidationSetting", 
        "RefusalReason", 
        "TypicalAction", 
        "ValidationType"
    ];

    // Развернуть "Формы" и "Данные"
    for (let i = 0; i < parent_tree_items.length; i++){
        await clickByText(parent_tree_items[i]);
    }

    // Развернуть все "AutoService", "Dictionaries", "MainObjectModel", "Services", "UserMetadata"
    for (let i = 0; i < child_tree_items.length; i++){
        await clickByText(child_tree_items[i]);
    }
    // Выделение нужных пакетов
    await clickElementsInArray(services.formForExport);
    await clickElementsInArray(autoServicesArray);  
    await clickElementsInArray(dictionariesArray);  
    await clickElementsInArray(mainObjectModelArray); 
    await clickElementsInArray(servicesArray); 
    await clickElementsInArray(userMetadataArray); 
    await clickElementsInArray(adaptersArray); 
    await clickElementsInArray(mainArray); 
    await clickElementsInArray(validationsArray); 
        
    console.log(`%c✅ ГОТОВО! ВСЕ ПАКЕТЫ ВЫДЕЛЕНЫ! ЖМИ ЭКСПОРТ! ТОЛЬКО ПРЕДУПРЕДИ ВСЕХ В ЧАТИКЕ!`, 'color: green; font-weight: bold');
    time = (performance.now() - time)/1000;
    console.log(`%c⏱️ ВРЕМЯ ВЫПОЛНЕНИЯ ~ ${time} секунд`, 'color: orange; font-weight: bold');
})();