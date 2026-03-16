function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { escapeHtml };
}
