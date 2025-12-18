function collectWorklogData() {
    const worklogs = [];
    
    const worklogBlocks = document.querySelectorAll('[id^="worklog-"]');
    
    worklogBlocks.forEach(block => {
        const worklogId = block.id.replace('worklog-', '');
        
        const userLink = block.querySelector('a.user-hover[rel]');
        const username = userLink ? userLink.getAttribute('rel') : null;
        const userDisplayName = userLink ? userLink.textContent.trim() : null;
        
        const durationElement = block.querySelector(`#wl-${worklogId}-d.worklog-duration`);
        const duration = durationElement ? durationElement.textContent.trim() : null;
        
        const commentElement = block.querySelector(`#wl-${worklogId}-c.worklog-comment`);
        const comment = commentElement ? commentElement.textContent.trim() : null;
        
        const dateElement = block.querySelector('.action-details .date');
        const date = dateElement ? dateElement.textContent.trim() : null;
        
        worklogs.push({
            id: worklogId,
            user: {
                username: username,
                displayName: userDisplayName
            },
            duration: duration,
            comment: comment,
            date: date
        });
    });
    
    return worklogs;
}

const worklogData = collectWorklogData();
console.log(worklogData);

worklogData.forEach(worklog => {
    console.log(`Worklog ${worklog.id}:`);
    console.log(`  Пользователь: ${worklog.user.displayName} (${worklog.user.username})`);
    console.log(`  Время: ${worklog.duration}`);
    console.log(`  Дата: ${worklog.date}`);
    console.log(`  Комментарий: ${worklog.comment}`);
    console.log('---');
});