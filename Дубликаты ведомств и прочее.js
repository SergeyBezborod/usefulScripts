// Перед выполнением скрипта нужно авторизоваться в прод МЭВ под учеткой с доступом до списка организаций
const url = "";

// Выгрузка со страницы ВИС
let wis_departments = []

const payload = {
    "locked": false,
    "start": 0,
    "max": 4000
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
            throw new Error(`Статус ошибки: ${response.status}`);
        }

        const text = await response.text();
        console.log(`%cЗапрос выполнен успешно, ответ:`, 'color: green; font-weight: bold')
        return text ? JSON.parse(text) : {};
    } catch (error) {
        console.log(`%cОшибка запроса ${url}:`, 'color: red; font-weight: bold');
        console.error(error.message);
        return {};
    }
}

async function getRequest(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Статус ошибки: ${response.status}`);
        }
        const data = await response.json();
        console.log(`%cЗапрос выполнен успешно`, 'color: green; font-weight: bold');
        return data;
    } catch (error) {
        console.log(`%cОшибка запроса ${url}:`, 'color: red; font-weight: bold');
        console.error(error.message);
        throw error;
    }
}

function findDuplicates(array, key) {
    const seen = new Set();
    const duplicates = {};

    array.forEach(item => {
        const keyValue = item[key];
        if (seen.has(keyValue)) {
            if (!duplicates[keyValue]) {
                duplicates[keyValue] = [array.find(i => i[key] === keyValue)];
            }
            duplicates[keyValue].push(item);
        } else {
            seen.add(keyValue);
        }
    });

    return duplicates;
}

function findUsersWithDuplicateDepartments(users, departmentDuplicates) {
    const duplicateDepartmentNames = Object.keys(departmentDuplicates);

    return users.filter(user => {
        return duplicateDepartmentNames.some(deptName =>
            user.department && user.department.includes(deptName)
        );
    }).map(user => {
        const userDuplicateDepartments = duplicateDepartmentNames.filter(deptName =>
            user.department && user.department.includes(deptName)
        );

        return {
            id: user.id,
            username: user.username,
            fio: user.fio || `${user.lastName} ${user.firstName} ${user.middleName}`.trim(),
            department: user.department,
            duplicateDepartments: userDuplicateDepartments,
            roles: user.roles,
            locked: user.locked
        };
    });
}

function findDuplicateDepartmentsWithoutUsers(users, departmentDuplicates) {
    const duplicateDepartmentNames = Object.keys(departmentDuplicates);

    const departmentsWithoutUsers = duplicateDepartmentNames.filter(deptName =>
        !users.some(user =>
            user.department && user.department.includes(deptName)
        )
    );

    return departmentsWithoutUsers;
}

function groupUsersByDuplicateDepartment(usersWithDuplicateDepartments) {
    const grouped = {};

    usersWithDuplicateDepartments.forEach(user => {
        user.duplicateDepartments.forEach(dept => {
            if (!grouped[dept]) {
                grouped[dept] = [];
            }
            grouped[dept].push({
                id: user.id,
                username: user.username,
                fio: user.fio,
                department: user.department,
                roles: user.roles,
                locked: user.locked
            });
        });
    });

    return grouped;
}

try {
    console.clear();
    const mew_departments = await getRequest(`${url}/adapter-web/rest/departments`);
    const users = await postRequest(`${url}adapter-web/rest/users/list`);

    const department_duplicates = findDuplicates(mew_departments, 'name');
    console.log(`%cДУБЛИКАТЫ ВЕДОМСТВ ПО НАЗВАНИЮ:`, 'color: blue; font-weight: bold', department_duplicates)

    const usersWithDuplicateDepartments = findUsersWithDuplicateDepartments(users, department_duplicates);
    const NoUsersWithDuplicateDepartments = findDuplicateDepartmentsWithoutUsers(users, department_duplicates);

    console.log(`%cПОЛЬЗОВАТЕЛЕЙ, У КОТОРЫХ УКАЗАНЫ ДУБЛИРУЮЩИЕСЯ ВЕДОМСТВА:`, 'color: blue; font-weight: bold', usersWithDuplicateDepartments.length);
    console.log(`%cДУБЛИРУЮЩИЕСЯ ОРГАНИЗАЦИИ БЕЗ ПОЛЬЗОВАТЕЛЕЙ: `, NoUsersWithDuplicateDepartments)

    if (usersWithDuplicateDepartments.length > 0) {
        const groupedUsers = groupUsersByDuplicateDepartment(usersWithDuplicateDepartments);

        const duplicateStats = {};
        Object.keys(groupedUsers).forEach(dept => {
            duplicateStats[dept] = groupedUsers[dept].length;
        });

        console.log(`%cДЛЯ ЭТИХ ДУБЛИРУЮЩИХСЯ ВЕДОМСТВ НАЗНАЧЕНЫ ПОЛЬЗОВАТЕЛИ:`, 'color: blue; font-weight: bold');
        const tableData = Object.entries(duplicateStats).map(([dept, count]) => ({
            'НАИМЕНОВАНИЕ ВЕДОМСТВА': dept,
            'КОЛ-ВО ПОЛЬЗОВАТЕЛЕЙ': count
        }));
        console.table(tableData);

        console.log(`%cИНФОРМАЦИЯ ПО ВЕДОМСТВАМ С ПОЛЬЗОВАТЕЛЯМИ:`, 'color: blue; font-weight: bold');
        Object.entries(groupedUsers).forEach(([dept, users]) => {
            console.log(dept, ": ", users);
        });

    } else {
        console.log('Нет пользователей с дублирующимися department');
    }

    const wisDepartmentsSet = new Set(wis_departments);
    const newOrganizations = mew_departments.filter(department =>
        !wisDepartmentsSet.has(department.id)
    );

    console.log(`%c СРАВНЕНИЕ ОРГАНИЗАЦИЙ:`, 'color: blue; font-weight: bold');
    console.log(`Всего в МЭВ: ${mew_departments.length} организаций`);
    console.log(`Всего в ВИС: ${wis_departments.length} организаций`);

    // Создаем Set для быстрого поиска
    const mew_ids_set = new Set(mew_departments.map(dept => dept.id));

    const existing_ids = wis_departments.filter(id => mew_ids_set.has(id));
    const missing_ids = wis_departments.filter(id => !mew_ids_set.has(id));

    console.log('Эти организации ВИС заведены в МЭВ:', existing_ids);
    console.log('Эти организации ВИС не заведены в МЭВ:', missing_ids);

    if (newOrganizations.length > 0) {
        const unmatch_departments = newOrganizations.map(org => ({
            id: org.id,
            name: org.name || 'не указано'
        }));

        console.log(`Эти организации МЭВ не заведены в ВИС`, unmatch_departments);
    } else {
        console.log(`Все организации совпадают`);
    }

} catch (error) {
    console.error('Ошибка при выполнении скрипта:', error);
}