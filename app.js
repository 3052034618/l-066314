// 企业资产折旧测算工具 - 核心逻辑

const state = {
    assets: [],
    params: {
        method: 'straight',
        calcStartYear: 2024,
        calcYears: 5,
        budgetYear: 2025,
        defaultYears: 5,
        defaultSalvage: 5,
        warnMonths: 6,
        warnEnable: true
    },
    result: null,
    schemes: [],
    selectedSchemeIds: []
};

// ========== 标签页切换 ==========
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById('tab-' + tabId).classList.add('active');
            
            if (tabId === 'result' && !state.result) {
                calculateDepreciation();
            }
            if (tabId === 'compare') {
                refreshCompareView();
            }
        });
    });
}

// ========== 资产导入 ==========
function initImportTab() {
    document.getElementById('btnParsePaste').addEventListener('click', parsePasteData);
    document.getElementById('btnClearPaste').addEventListener('click', () => {
        document.getElementById('pasteArea').value = '';
    });
    document.getElementById('btnAddRow').addEventListener('click', addEmptyRow);
    document.getElementById('btnClearAll').addEventListener('click', clearAllAssets);
    document.getElementById('btnLoadDemo').addEventListener('click', loadDemoData);
    document.getElementById('btnBatchApply').addEventListener('click', batchApply);
    document.getElementById('btnPasteArea').addEventListener('click', focusPasteArea);
    
    const checkAll = document.getElementById('checkAllAssets');
    if (checkAll) {
        checkAll.addEventListener('change', (e) => {
            const checked = e.target.checked;
            for (const asset of state.assets) {
                asset.selected = checked;
            }
            renderAssetTable();
        });
    }
}

function focusPasteArea() {
    document.getElementById('pasteArea').focus();
}

function parsePasteData() {
    const text = document.getElementById('pasteArea').value.trim();
    if (!text) {
        alert('请先粘贴资产数据');
        return;
    }
    
    const lines = text.split('\n').filter(line => line.trim());
    let parsedCount = 0;
    
    for (const line of lines) {
        const parts = line.split(/[\t,，]/).map(p => p.trim());
        if (parts.length < 3) continue;
        
        const asset = {
            id: generateId(),
            name: parts[0] || '',
            category: parts[1] || '',
            value: parseFloat(parts[2]) || 0,
            department: parts[3] || '',
            years: state.params.defaultYears,
            startDate: getDefaultDate(),
            salvage: state.params.defaultSalvage,
            remark: parts[4] || ''
        };
        
        if (asset.name && asset.value > 0) {
            const presetYears = getPresetYears(asset.category);
            if (presetYears) {
                asset.years = presetYears;
            }
            state.assets.push(asset);
            parsedCount++;
        }
    }
    
    if (parsedCount > 0) {
        renderAssetTable();
        state.result = null;
        alert(`成功解析 ${parsedCount} 条资产数据`);
        document.getElementById('pasteArea').value = '';
    } else {
        alert('未能解析到有效资产数据，请检查格式');
    }
}

function getDefaultDate() {
    const now = new Date();
    return `${now.getFullYear()}-01-01`;
}

function getPresetYears(category) {
    const presets = document.querySelectorAll('.preset-years');
    for (const preset of presets) {
        if (preset.dataset.category === category) {
            return parseInt(preset.value) || null;
        }
    }
    return null;
}

function addEmptyRow() {
    const asset = {
        id: generateId(),
        name: '',
        category: '',
        value: 0,
        department: '',
        years: state.params.defaultYears,
        startDate: getDefaultDate(),
        salvage: state.params.defaultSalvage,
        remark: ''
    };
    state.assets.push(asset);
    renderAssetTable();
    state.result = null;
}

function clearAllAssets() {
    if (state.assets.length === 0) return;
    if (!confirm('确定要清空全部资产数据吗？')) return;
    state.assets = [];
    renderAssetTable();
    state.result = null;
}

function loadDemoData() {
    if (state.assets.length > 0 && !confirm('加载示例数据将覆盖当前数据，是否继续？')) {
        return;
    }
    
    state.assets = [
        { id: generateId(), name: '办公电脑A', category: '电子设备', value: 5000, department: '行政部', years: 3, startDate: '2023-01-15', salvage: 5, remark: '财务部使用' },
        { id: generateId(), name: '办公电脑B', category: '电子设备', value: 5000, department: '行政部', years: 3, startDate: '2023-06-01', salvage: 5, remark: '人事使用' },
        { id: generateId(), name: '打印机', category: '电子设备', value: 3000, department: '行政部', years: 3, startDate: '2022-03-10', salvage: 5, remark: '' },
        { id: generateId(), name: '生产设备A', category: '机器设备', value: 120000, department: '生产部', years: 10, startDate: '2020-01-01', salvage: 10, remark: '主力设备' },
        { id: generateId(), name: '生产设备B', category: '机器设备', value: 80000, department: '生产部', years: 10, startDate: '2021-07-01', salvage: 10, remark: '辅助设备' },
        { id: generateId(), name: '运输货车', category: '运输工具', value: 150000, department: '物流部', years: 4, startDate: '2022-04-01', salvage: 5, remark: '' },
        { id: generateId(), name: '办公桌椅组', category: '办公家具', value: 8000, department: '行政部', years: 5, startDate: '2021-01-01', salvage: 5, remark: '' },
        { id: generateId(), name: '厂房建筑', category: '房屋建筑物', value: 2000000, department: '生产部', years: 20, startDate: '2018-01-01', salvage: 5, remark: '主要生产厂房' },
        { id: generateId(), name: '研发服务器', category: '电子设备', value: 25000, department: '研发部', years: 3, startDate: '2023-03-01', salvage: 5, remark: '高性能服务器' },
        { id: generateId(), name: '笔记本电脑', category: '电子设备', value: 8000, department: '销售部', years: 3, startDate: '2023-09-01', salvage: 5, remark: '销售外勤使用' }
    ];
    
    renderAssetTable();
    state.result = null;
    alert('示例数据已加载');
}

function batchApply() {
    if (state.assets.length === 0) {
        alert('暂无资产数据');
        return;
    }
    
    const years = document.getElementById('batchYears').value;
    const salvage = document.getElementById('batchSalvage').value;
    const date = document.getElementById('batchDate').value;
    const scope = document.getElementById('batchScope').value;
    
    if (!years && !salvage && !date) {
        alert('请至少填写一项调整内容');
        return;
    }
    
    let targetAssets;
    if (scope === 'selected') {
        targetAssets = state.assets.filter(a => a.selected);
        if (targetAssets.length === 0) {
            alert('请先勾选要批量调整的资产行');
            return;
        }
    } else {
        targetAssets = state.assets;
    }
    
    let updatedFields = 0;
    for (const asset of targetAssets) {
        if (years) {
            asset.years = parseInt(years);
            updatedFields++;
        }
        if (salvage) {
            asset.salvage = parseFloat(salvage);
            updatedFields++;
        }
        if (date) {
            asset.startDate = date;
            updatedFields++;
        }
    }
    
    renderAssetTable();
    state.result = null;
    alert(`已对 ${targetAssets.length} 项资产批量更新 ${updatedFields} 项字段`);
}

function renderAssetTable() {
    const tbody = document.getElementById('assetTableBody');
    const countEl = document.getElementById('assetCount');
    
    countEl.textContent = `共 ${state.assets.length} 项资产`;
    
    if (state.assets.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="11">暂无资产数据，请粘贴或手动添加</td></tr>';
        const checkAll = document.getElementById('checkAllAssets');
        if (checkAll) checkAll.checked = false;
        return;
    }
    
    let html = '';
    state.assets.forEach((asset, index) => {
        const checked = asset.selected ? 'checked' : '';
        html += `
            <tr data-id="${asset.id}" class="${asset.selected ? 'row-selected' : ''}">
                <td><input type="checkbox" class="row-checkbox" data-id="${asset.id}" ${checked}></td>
                <td>${index + 1}</td>
                <td><input type="text" class="col-name" value="${escapeHtml(asset.name)}"></td>
                <td><input type="text" class="col-category" value="${escapeHtml(asset.category)}"></td>
                <td><input type="number" class="col-value" value="${asset.value}" min="0" step="0.01"></td>
                <td><input type="text" class="col-department" value="${escapeHtml(asset.department)}"></td>
                <td><input type="number" class="col-years" value="${asset.years}" min="1" max="50"></td>
                <td><input type="date" class="col-startDate" value="${asset.startDate}"></td>
                <td><input type="number" class="col-salvage" value="${asset.salvage}" min="0" max="100" step="0.1"></td>
                <td><input type="text" class="col-remark" value="${escapeHtml(asset.remark)}"></td>
                <td><button class="action-btn btn-delete" data-id="${asset.id}">删除</button></td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
    
    const checkAll = document.getElementById('checkAllAssets');
    if (checkAll) {
        const allSelected = state.assets.every(a => a.selected);
        checkAll.checked = allSelected && state.assets.length > 0;
    }
    
    tbody.querySelectorAll('input').forEach(input => {
        input.addEventListener('change', (e) => {
            const row = e.target.closest('tr');
            if (!row) return;
            const id = row.dataset.id;
            const asset = state.assets.find(a => a.id === id);
            if (!asset) return;
            
            const className = e.target.className;
            
            if (className === 'row-checkbox') {
                asset.selected = e.target.checked;
                row.classList.toggle('row-selected', e.target.checked);
                const allSelected = state.assets.every(a => a.selected);
                if (checkAll) checkAll.checked = allSelected;
                return;
            }
            
            let field = className.replace('col-', '');
            let value = e.target.value;
            
            if (field === 'value' || field === 'years' || field === 'salvage') {
                value = parseFloat(value) || 0;
            }
            
            asset[field] = value;
            state.result = null;
        });
    });
    
    tbody.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.target.dataset.id;
            state.assets = state.assets.filter(a => a.id !== id);
            renderAssetTable();
            state.result = null;
        });
    });
}

// ========== 参数设置 ==========
function initParamsTab() {
    document.getElementById('btnCalculate').addEventListener('click', () => {
        updateParamsFromUI();
        calculateDepreciation();
        switchToTab('result');
    });
    
    document.getElementById('btnApplyPresets').addEventListener('click', applyCategoryPresets);
}

function updateParamsFromUI() {
    const methodRadio = document.querySelector('input[name="deprMethod"]:checked');
    state.params.method = methodRadio ? methodRadio.value : 'straight';
    state.params.calcStartYear = parseInt(document.getElementById('calcStartYear').value) || 2024;
    state.params.calcYears = parseInt(document.getElementById('calcYears').value) || 5;
    state.params.budgetYear = parseInt(document.getElementById('budgetYear').value) || 2025;
    state.params.defaultYears = parseInt(document.getElementById('defaultYears').value) || 5;
    state.params.defaultSalvage = parseFloat(document.getElementById('defaultSalvage').value) || 5;
    state.params.warnMonths = parseInt(document.getElementById('warnMonths').value) || 6;
    state.params.warnEnable = document.getElementById('warnEnable').checked;
}

function applyCategoryPresets() {
    if (state.assets.length === 0) {
        alert('暂无资产数据');
        return;
    }
    
    const presets = document.querySelectorAll('.preset-years');
    const presetMap = {};
    presets.forEach(p => {
        presetMap[p.dataset.category] = parseInt(p.value) || 0;
    });
    
    let updated = 0;
    for (const asset of state.assets) {
        if (asset.category && presetMap[asset.category]) {
            asset.years = presetMap[asset.category];
            updated++;
        }
    }
    
    renderAssetTable();
    state.result = null;
    alert(`已更新 ${updated} 项资产的使用年限`);
}

// ========== 折旧计算核心 ==========
function calculateDepreciation() {
    if (state.assets.length === 0) {
        state.result = null;
        renderResult();
        return;
    }
    
    updateParamsFromUI();
    
    const result = {
        totalAssets: state.assets.length,
        totalValue: 0,
        budgetYearDepr: 0,
        monthlyDepr: 0,
        expiringCount: 0,
        yearlyDetail: [],
        monthlyDetail: [],
        deptSummary: {},
        expiringAssets: []
    };
    
    for (const asset of state.assets) {
        result.totalValue += asset.value;
        
        const deprSchedule = calcAssetDepreciation(asset);
        
        for (const item of deprSchedule.yearly) {
            if (!result.yearlyDetail.find(y => y.year === item.year)) {
                result.yearlyDetail.push({ year: item.year, totalDepr: 0, assets: [] });
            }
            const yearData = result.yearlyDetail.find(y => y.year === item.year);
            yearData.totalDepr += item.depr;
            yearData.assets.push({
                assetId: asset.id,
                assetName: asset.name,
                depr: item.depr
            });
        }
        
        for (const item of deprSchedule.monthly) {
            if (!result.monthlyDetail.find(m => m.month === item.month)) {
                result.monthlyDetail.push({ month: item.month, totalDepr: 0 });
            }
            const monthData = result.monthlyDetail.find(m => m.month === item.month);
            monthData.totalDepr += item.depr;
        }
        
        const budgetYearData = deprSchedule.yearly.find(y => y.year === state.params.budgetYear);
        const budgetYearDepr = budgetYearData ? budgetYearData.depr : 0;
        result.budgetYearDepr += budgetYearDepr;
        
        if (!result.deptSummary[asset.department || '未分配']) {
            result.deptSummary[asset.department || '未分配'] = {
                count: 0,
                value: 0,
                yearDepr: 0,
                monthDepr: 0
            };
        }
        const dept = result.deptSummary[asset.department || '未分配'];
        dept.count++;
        dept.value += asset.value;
        dept.yearDepr += budgetYearDepr;
        dept.monthDepr += budgetYearDepr / 12;
        
        const remainingMonths = calcRemainingMonths(asset);
        if (state.params.warnEnable && remainingMonths <= state.params.warnMonths && remainingMonths > 0) {
            result.expiringCount++;
            result.expiringAssets.push({
                ...asset,
                remainingMonths: remainingMonths,
                endDate: calcEndDate(asset)
            });
        }
    }
    
    result.monthlyDepr = result.budgetYearDepr / 12;
    
    result.yearlyDetail.sort((a, b) => a.year - b.year);
    result.monthlyDetail.sort((a, b) => a.month.localeCompare(b.month));
    
    state.result = result;
    renderResult();
}

function calcAssetDepreciation(asset) {
    const { value, salvage, years, startDate } = asset;
    const salvageValue = value * (salvage / 100);
    const depreciableBase = value - salvageValue;
    const method = state.params.method;
    
    const start = new Date(startDate);
    const startYear = start.getFullYear();
    const startMonth = start.getMonth() + 1;
    const totalMonths = years * 12;
    
    const calcStartY = state.params.calcStartYear;
    const calcYearCount = state.params.calcYears;
    const calcStartDate = new Date(calcStartY, 0, 1);
    const calcEndDate = new Date(calcStartY + calcYearCount, 0, 1);
    
    const monthlyArr = [];
    let currentDate = new Date(startYear, startMonth - 1, 1);
    
    if (method === 'straight') {
        const yearlyDeprFull = depreciableBase / years;
        const monthlyDeprFull = yearlyDeprFull / 12;
        
        for (let m = 0; m < totalMonths; m++) {
            const year = currentDate.getFullYear();
            const monthStr = `${year}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
            
            if (currentDate >= calcStartDate && currentDate < calcEndDate) {
                monthlyArr.push({ month: monthStr, depr: monthlyDeprFull });
            }
            
            currentDate.setMonth(currentDate.getMonth() + 1);
        }
    } else if (method === 'double') {
        const rate = 2 / years;
        let bookValue = value;
        const lastTwoStart = totalMonths - 24;
        
        for (let m = 0; m < totalMonths; m++) {
            let monthDepr;
            if (m >= lastTwoStart) {
                const remaining = totalMonths - m;
                const baseForSL = Math.max(bookValue - salvageValue, 0);
                monthDepr = baseForSL / remaining;
            } else {
                monthDepr = bookValue * rate / 12;
            }
            
            const year = currentDate.getFullYear();
            const monthStr = `${year}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
            
            if (currentDate >= calcStartDate && currentDate < calcEndDate) {
                monthlyArr.push({ month: monthStr, depr: monthDepr });
            }
            
            bookValue -= monthDepr;
            currentDate.setMonth(currentDate.getMonth() + 1);
        }
    } else if (method === 'sumyears') {
        let sy = 0;
        for (let i = 1; i <= years; i++) sy += i;
        
        for (let yearIdx = 0; yearIdx < years; yearIdx++) {
            const factor = years - yearIdx;
            const yearDeprTotal = depreciableBase * factor / sy;
            const monthDepr = yearDeprTotal / 12;
            
            for (let m = 0; m < 12; m++) {
                const year = currentDate.getFullYear();
                const monthStr = `${year}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
                
                if (currentDate >= calcStartDate && currentDate < calcEndDate) {
                    monthlyArr.push({ month: monthStr, depr: monthDepr });
                }
                
                currentDate.setMonth(currentDate.getMonth() + 1);
            }
        }
    }
    
    const yearlyMap = {};
    for (const item of monthlyArr) {
        const y = item.month.substring(0, 4);
        const yNum = parseInt(y);
        yearlyMap[yNum] = (yearlyMap[yNum] || 0) + item.depr;
    }
    
    const yearly = [];
    const sortedYears = Object.keys(yearlyMap).map(Number).sort((a, b) => a - b);
    for (const y of sortedYears) {
        yearly.push({ year: y, depr: yearlyMap[y] });
    }
    
    return { yearly, monthly: monthlyArr };
}

function calcRemainingMonths(asset) {
    const start = new Date(asset.startDate);
    const totalMonths = asset.years * 12;
    
    const endYear = start.getFullYear() + Math.floor((start.getMonth() + totalMonths) / 12);
    const endMonth = (start.getMonth() + totalMonths) % 12;
    const end = new Date(endYear, endMonth, start.getDate());
    
    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth();
    
    const endYearMonth = end.getFullYear() * 12 + end.getMonth();
    const nowYearMonth = nowYear * 12 + nowMonth;
    
    const remaining = endYearMonth - nowYearMonth;
    return Math.max(0, remaining);
}

function calcEndDate(asset) {
    const start = new Date(asset.startDate);
    const totalMonths = asset.years * 12;
    const endYear = start.getFullYear() + Math.floor((start.getMonth() + totalMonths - 1) / 12);
    const endMonth = (start.getMonth() + totalMonths - 1) % 12;
    const lastDay = new Date(endYear, endMonth + 1, 0).getDate();
    const endDay = Math.min(start.getDate(), lastDay);
    return new Date(endYear, endMonth, endDay);
}

// ========== 结果展示 ==========
function initResultTab() {
    document.getElementById('btnRefreshResult').addEventListener('click', calculateDepreciation);
    document.getElementById('btnExportDetail').addEventListener('click', exportDetail);
    
    document.querySelectorAll('input[name="resultView"]').forEach(radio => {
        radio.addEventListener('change', renderDetailTable);
    });
}

function renderResult() {
    if (!state.result) {
        document.getElementById('sumTotalAssets').textContent = '0';
        document.getElementById('sumTotalValue').textContent = '0.00';
        document.getElementById('sumBudgetDepr').textContent = '0.00';
        document.getElementById('sumMonthlyDepr').textContent = '0.00';
        document.getElementById('sumExpiring').textContent = '0';
        return;
    }
    
    const r = state.result;
    document.getElementById('sumTotalAssets').textContent = r.totalAssets;
    document.getElementById('sumTotalValue').textContent = formatMoney(r.totalValue);
    document.getElementById('sumBudgetDepr').textContent = formatMoney(r.budgetYearDepr);
    document.getElementById('sumMonthlyDepr').textContent = formatMoney(r.monthlyDepr);
    document.getElementById('sumExpiring').textContent = r.expiringCount;
    
    renderDeptSummary();
    renderDetailTable();
    renderExpiringTable();
}

function renderDeptSummary() {
    const tbody = document.getElementById('deptSummaryBody');
    if (!state.result) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="6">暂无数据</td></tr>';
        return;
    }
    
    const depts = state.result.deptSummary;
    const totalDepr = state.result.budgetYearDepr;
    
    let html = '';
    const entries = Object.entries(depts).sort((a, b) => b[1].yearDepr - a[1].yearDepr);
    
    for (const [dept, data] of entries) {
        const ratio = totalDepr > 0 ? (data.yearDepr / totalDepr * 100).toFixed(1) : 0;
        html += `
            <tr>
                <td>${escapeHtml(dept)}</td>
                <td>${data.count}</td>
                <td>${formatMoney(data.value)}</td>
                <td>${formatMoney(data.yearDepr)}</td>
                <td>${formatMoney(data.monthDepr)}</td>
                <td>${ratio}%</td>
            </tr>
        `;
    }
    
    if (html === '') {
        html = '<tr class="empty-row"><td colspan="6">暂无数据</td></tr>';
    }
    
    tbody.innerHTML = html;
    
    const totalCount = entries.reduce((sum, [, d]) => sum + d.count, 0);
    const totalValue = entries.reduce((sum, [, d]) => sum + d.value, 0);
    const totalMonthDepr = entries.reduce((sum, [, d]) => sum + d.monthDepr, 0);
    
    document.getElementById('deptTotalCount').textContent = totalCount;
    document.getElementById('deptTotalValue').textContent = formatMoney(totalValue);
    document.getElementById('deptTotalDepr').textContent = formatMoney(totalDepr);
    document.getElementById('deptTotalMonthly').textContent = formatMoney(totalMonthDepr);
}

function renderDetailTable() {
    const thead = document.getElementById('detailTableHead');
    const tbody = document.getElementById('detailTableBody');
    
    if (!state.result) {
        thead.innerHTML = '';
        tbody.innerHTML = '<tr class="empty-row"><td>暂无测算数据，请先进行测算</td></tr>';
        return;
    }
    
    const viewType = document.querySelector('input[name="resultView"]:checked').value;
    
    if (viewType === 'yearly') {
        const years = state.result.yearlyDetail.map(y => y.year);
        
        let headHtml = '<tr><th>资产名称</th><th>资产类别</th><th>使用部门</th>';
        for (const year of years) {
            headHtml += `<th>${year}年折旧(元)</th>`;
        }
        headHtml += '</tr>';
        thead.innerHTML = headHtml;
        
        let bodyHtml = '';
        for (const asset of state.assets) {
            bodyHtml += `<tr><td>${escapeHtml(asset.name)}</td><td>${escapeHtml(asset.category)}</td><td>${escapeHtml(asset.department)}</td>`;
            
            for (const yearData of state.result.yearlyDetail) {
                const assetData = yearData.assets.find(a => a.assetId === asset.id);
                bodyHtml += `<td>${formatMoney(assetData ? assetData.depr : 0)}</td>`;
            }
            
            bodyHtml += '</tr>';
        }
        
        bodyHtml += '<tr class="total-row"><td colspan="3">合计</td>';
        for (const yearData of state.result.yearlyDetail) {
            bodyHtml += `<td>${formatMoney(yearData.totalDepr)}</td>`;
        }
        bodyHtml += '</tr>';
        
        tbody.innerHTML = bodyHtml;
    } else {
        const months = state.result.monthlyDetail.map(m => m.month);
        
        let headHtml = '<tr><th>月份</th><th>月度折旧额(元)</th></tr>';
        thead.innerHTML = headHtml;
        
        let bodyHtml = '';
        for (const monthData of state.result.monthlyDetail) {
            bodyHtml += `<tr><td>${monthData.month}</td><td>${formatMoney(monthData.totalDepr)}</td></tr>`;
        }
        
        tbody.innerHTML = bodyHtml || '<tr class="empty-row"><td colspan="2">暂无月度数据</td></tr>';
    }
}

function renderExpiringTable() {
    const tbody = document.getElementById('expiringTableBody');
    
    if (!state.result || state.result.expiringAssets.length === 0) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="7">暂无即将到期资产</td></tr>';
        return;
    }
    
    let html = '';
    const expiring = [...state.result.expiringAssets].sort((a, b) => a.remainingMonths - b.remainingMonths);
    
    for (const asset of expiring) {
        const endDateStr = asset.endDate ? formatDate(asset.endDate) : '-';
        html += `
            <tr class="expiring-row">
                <td>${escapeHtml(asset.name)} <span class="expiring-tag">即将到期</span></td>
                <td>${escapeHtml(asset.category)}</td>
                <td>${escapeHtml(asset.department)}</td>
                <td>${formatMoney(asset.value)}</td>
                <td>${asset.startDate}</td>
                <td><strong style="color: #fa8c16;">${asset.remainingMonths}个月</strong></td>
                <td>${endDateStr}</td>
            </tr>
        `;
    }
    
    tbody.innerHTML = html;
}

// ========== 方案对比 ==========
function initCompareTab() {
    document.getElementById('btnSaveScheme').addEventListener('click', showSaveSchemeModal);
    document.getElementById('btnLoadScheme').addEventListener('click', loadSelectedScheme);
    document.getElementById('btnDeleteScheme').addEventListener('click', deleteSelectedScheme);
    document.getElementById('btnGenerateSummary').addEventListener('click', generateBudgetSummary);
    document.getElementById('btnCopySummary').addEventListener('click', copyBudgetSummary);
    
    document.getElementById('modalClose').addEventListener('click', hideModal);
    document.getElementById('modalCancel').addEventListener('click', hideModal);
    document.getElementById('modalConfirm').addEventListener('click', confirmSaveScheme);
}

function showSaveSchemeModal() {
    if (!state.result) {
        alert('请先进行测算后再保存方案');
        return;
    }
    document.getElementById('schemeModal').style.display = 'flex';
    document.getElementById('schemeName').value = '';
    document.getElementById('schemeRemark').value = '';
    document.getElementById('schemeName').focus();
}

function hideModal() {
    document.getElementById('schemeModal').style.display = 'none';
}

function confirmSaveScheme() {
    const name = document.getElementById('schemeName').value.trim();
    if (!name) {
        alert('请输入方案名称');
        return;
    }
    
    const scheme = {
        id: generateId(),
        name: name,
        remark: document.getElementById('schemeRemark').value.trim(),
        createTime: new Date().toISOString(),
        assets: JSON.parse(JSON.stringify(state.assets)),
        params: JSON.parse(JSON.stringify(state.params)),
        result: state.result ? JSON.parse(JSON.stringify(state.result)) : null
    };
    
    state.schemes.push(scheme);
    saveSchemesToStorage();
    refreshSchemeList();
    hideModal();
    alert('方案保存成功');
}

function loadSelectedScheme() {
    const selected = state.schemes.filter(s => state.selectedSchemeIds.includes(s.id));
    if (selected.length === 0) {
        alert('请先选择一个方案');
        return;
    }
    if (selected.length > 1) {
        alert('请只选择一个方案进行加载');
        return;
    }
    
    const scheme = selected[0];
    if (!confirm(`确定要加载方案"${scheme.name}"吗？当前数据将被覆盖。`)) {
        return;
    }
    
    state.assets = JSON.parse(JSON.stringify(scheme.assets));
    state.params = JSON.parse(JSON.stringify(scheme.params));
    
    updateParamsToUI();
    renderAssetTable();
    state.result = scheme.result ? JSON.parse(JSON.stringify(scheme.result)) : null;
    renderResult();
    
    switchToTab('result');
    alert('方案加载成功');
}

function deleteSelectedScheme() {
    if (state.selectedSchemeIds.length === 0) {
        alert('请先选择要删除的方案');
        return;
    }
    
    if (!confirm(`确定要删除选中的 ${state.selectedSchemeIds.length} 个方案吗？`)) {
        return;
    }
    
    state.schemes = state.schemes.filter(s => !state.selectedSchemeIds.includes(s.id));
    state.selectedSchemeIds = [];
    saveSchemesToStorage();
    refreshSchemeList();
    refreshCompareTable();
}

function refreshSchemeList() {
    const container = document.getElementById('schemeCards');
    
    if (state.schemes.length === 0) {
        container.innerHTML = '<div class="empty-scheme">暂无保存的方案</div>';
        return;
    }
    
    let html = '';
    for (const scheme of state.schemes) {
        const isSelected = state.selectedSchemeIds.includes(scheme.id);
        const createDate = new Date(scheme.createTime).toLocaleString('zh-CN');
        const totalAssets = scheme.assets.length;
        const totalValue = scheme.result ? formatMoney(scheme.result.totalValue) : '-';
        const yearDepr = scheme.result ? formatMoney(scheme.result.budgetYearDepr) : '-';
        
        html += `
            <div class="scheme-card ${isSelected ? 'selected' : ''}" data-id="${scheme.id}">
                <div class="scheme-card-header">
                    <span class="scheme-card-title">${escapeHtml(scheme.name)}</span>
                    <input type="checkbox" class="scheme-card-checkbox" data-id="${scheme.id}" ${isSelected ? 'checked' : ''}>
                </div>
                <div class="scheme-card-info">
                    <div><span>资产数</span><span>${totalAssets}项</span></div>
                    <div><span>资产原值</span><span>${totalValue}</span></div>
                    <div><span>年折旧额</span><span>${yearDepr}</span></div>
                    <div><span>折旧方法</span><span>${getMethodName(scheme.params.method)}</span></div>
                </div>
                ${scheme.remark ? `<div class="scheme-card-remark">${escapeHtml(scheme.remark)}</div>` : ''}
                <div class="scheme-card-remark" style="color: #bbb;">${createDate}</div>
            </div>
        `;
    }
    
    container.innerHTML = html;
    
    container.querySelectorAll('.scheme-card-checkbox').forEach(checkbox => {
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = checkbox.dataset.id;
            if (checkbox.checked) {
                if (!state.selectedSchemeIds.includes(id)) {
                    state.selectedSchemeIds.push(id);
                }
            } else {
                state.selectedSchemeIds = state.selectedSchemeIds.filter(sid => sid !== id);
            }
            checkbox.closest('.scheme-card').classList.toggle('selected', checkbox.checked);
            refreshCompareTable();
        });
    });
    
    container.querySelectorAll('.scheme-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.classList.contains('scheme-card-checkbox')) return;
            const checkbox = card.querySelector('.scheme-card-checkbox');
            checkbox.checked = !checkbox.checked;
            checkbox.click();
        });
    });
}

function refreshCompareTable() {
    const thead = document.getElementById('compareTableHead');
    const tbody = document.getElementById('compareTableBody');
    
    let columns = ['当前方案'];
    for (const id of state.selectedSchemeIds) {
        const scheme = state.schemes.find(s => s.id === id);
        if (scheme) {
            columns.push(scheme.name);
        }
    }
    
    let headHtml = '<tr><th>对比项目</th>';
    for (const col of columns) {
        headHtml += `<th>${escapeHtml(col)}</th>`;
    }
    headHtml += '</tr>';
    thead.innerHTML = headHtml;
    
    const rows = [
        { label: '资产数量', key: 'totalAssets', format: v => v + ' 项' },
        { label: '资产原值总额', key: 'totalValue', format: v => formatMoney(v) + ' 元' },
        { label: '预算年度折旧额', key: 'budgetYearDepr', format: v => formatMoney(v) + ' 元' },
        { label: '月度折旧额', key: 'monthlyDepr', format: v => formatMoney(v) + ' 元' },
        { label: '折旧方法', key: 'method', format: v => getMethodName(v), fromParams: true },
        { label: '平均使用年限', key: 'avgYears', format: v => v ? v.toFixed(1) + ' 年' : '-' },
        { label: '即将到期资产数', key: 'expiringCount', format: v => v + ' 项' }
    ];
    
    const schemes = [
        { assets: state.assets, params: state.params, result: state.result },
        ...state.selectedSchemeIds.map(id => state.schemes.find(s => s.id === id)).filter(Boolean)
    ];
    
    let bodyHtml = '';
    for (const row of rows) {
        bodyHtml += `<tr><td>${row.label}</td>`;
        for (const scheme of schemes) {
            let value;
            if (row.fromParams) {
                value = scheme.params ? scheme.params[row.key] : '-';
            } else if (row.key === 'avgYears') {
                if (scheme.assets && scheme.assets.length > 0) {
                    const totalY = scheme.assets.reduce((sum, a) => sum + a.years, 0);
                    value = totalY / scheme.assets.length;
                } else {
                    value = null;
                }
            } else {
                value = scheme.result ? scheme.result[row.key] : '-';
            }
            bodyHtml += `<td>${value === '-' || value === null ? '-' : row.format(value)}</td>`;
        }
        bodyHtml += '</tr>';
    }
    
    tbody.innerHTML = bodyHtml;
}

function refreshCompareView() {
    refreshSchemeList();
    refreshCompareTable();
    generateBudgetSummary();
}

function generateBudgetSummary() {
    if (!state.result) {
        document.getElementById('budgetSummary').innerHTML = '<p>请先进行测算，系统将自动生成预算摘要。</p>';
        return;
    }
    
    const r = state.result;
    const p = state.params;
    const methodName = getMethodName(p.method);
    
    const depts = Object.entries(r.deptSummary).sort((a, b) => b[1].yearDepr - a[1].yearDepr);
    const maxDept = depts[0];
    
    let html = `
        <p><strong>一、测算概况</strong></p>
        <p>本次测算共纳入资产 <strong>${r.totalAssets}</strong> 项，资产原值总额 <strong>${formatMoney(r.totalValue)}</strong> 元。采用 <strong>${methodName}</strong> 计提折旧，测算期间为 ${p.calcStartYear} 年至 ${p.calcStartYear + p.calcYears - 1} 年，共 ${p.calcYears} 个年度。</p>
        
        <p><strong>二、预算年度（${p.budgetYear}年）折旧情况</strong></p>
        <p>预算年度预计折旧总额为 <strong>${formatMoney(r.budgetYearDepr)}</strong> 元，月均折旧 <strong>${formatMoney(r.monthlyDepr)}</strong> 元。</p>
    `;
    
    if (depts.length > 0) {
        html += `<p><strong>三、部门费用分布</strong></p><p>折旧费用按部门分布如下：`;
        for (const [dept, data] of depts) {
            const ratio = r.budgetYearDepr > 0 ? (data.yearDepr / r.budgetYearDepr * 100).toFixed(1) : 0;
            html += `<br>　　${escapeHtml(dept)}：${formatMoney(data.yearDepr)} 元（占比 ${ratio}%）`;
        }
        html += `</p>`;
    }
    
    if (r.expiringCount > 0) {
        html += `
            <p><strong>四、资产到期提醒</strong></p>
            <p>未来 ${p.warnMonths} 个月内即将折旧完毕的资产有 <strong style="color: #fa8c16;">${r.expiringCount}</strong> 项，请提前做好资产更新或处置规划。</p>
        `;
    }
    
    html += `
        <p><strong>五、说明</strong></p>
        <p>本测算结果仅供预算编制参考，不影响正式账务数据。实际折旧以财务系统为准。</p>
    `;
    
    document.getElementById('budgetSummary').innerHTML = html;
}

function copyBudgetSummary() {
    const summaryEl = document.getElementById('budgetSummary');
    const text = summaryEl.innerText.trim();
    
    if (!text || text === '请先进行测算，系统将自动生成预算摘要。') {
        alert('请先生成预算摘要');
        return;
    }
    
    navigator.clipboard.writeText(text).then(() => {
        alert('摘要已复制到剪贴板');
    }).catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('摘要已复制到剪贴板');
    });
}

// ========== 导出功能 ==========
function initExport() {
    document.getElementById('btnExportAll').addEventListener('click', exportAll);
}

function exportDetail() {
    if (!state.result) {
        alert('请先进行测算');
        return;
    }
    
    const methodName = getMethodName(state.params.method);
    const budgetY = state.params.budgetYear;
    
    let csv = '\ufeff';
    
    csv += '资产折旧测算明细\r\n';
    csv += `折旧方法,${methodName}\r\n`;
    csv += `预算年度,${budgetY}年\r\n`;
    csv += `导出时间,${new Date().toLocaleString('zh-CN')}\r\n`;
    csv += '\r\n';
    
    const years = state.result.yearlyDetail.map(y => y.year);
    
    const headers = ['序号', '资产名称', '资产类别', '使用部门', '购置金额(元)', '启用日期', '使用年限(年)', '残值率(%)', '残值(元)'];
    for (const y of years) {
        headers.push(`${y}年折旧(元)`);
    }
    headers.push(`预算年度(${budgetY}年)折旧(元)`);
    headers.push('备注');
    
    csv += headers.join(',') + '\r\n';
    
    let totalValue = 0;
    let totalSalvage = 0;
    const yearTotals = {};
    let totalBudgetDepr = 0;
    for (const y of years) yearTotals[y] = 0;
    
    state.assets.forEach((asset, idx) => {
        const row = [];
        row.push(idx + 1);
        row.push(`"${(asset.name || '').replace(/"/g, '""')}"`);
        row.push(`"${(asset.category || '').replace(/"/g, '""')}"`);
        row.push(`"${(asset.department || '').replace(/"/g, '""')}"`);
        row.push(Number(asset.value).toFixed(2));
        row.push(asset.startDate || '');
        row.push(asset.years);
        row.push(Number(asset.salvage).toFixed(2));
        
        const salvageVal = asset.value * asset.salvage / 100;
        row.push(salvageVal.toFixed(2));
        
        totalValue += Number(asset.value);
        totalSalvage += salvageVal;
        
        let budgetDepr = 0;
        for (const y of years) {
            const yData = state.result.yearlyDetail.find(d => d.year === y);
            let d = 0;
            if (yData) {
                const a = yData.assets.find(x => x.assetId === asset.id);
                d = a ? a.depr : 0;
            }
            row.push(d.toFixed(2));
            yearTotals[y] += d;
            if (y === budgetY) budgetDepr = d;
        }
        row.push(budgetDepr.toFixed(2));
        totalBudgetDepr += budgetDepr;
        
        row.push(`"${(asset.remark || '').replace(/"/g, '""')}"`);
        
        csv += row.join(',') + '\r\n';
    });
    
    csv += '\r\n';
    
    const totalRow = [];
    totalRow.push('');
    totalRow.push('合计');
    totalRow.push('');
    totalRow.push('');
    totalRow.push(totalValue.toFixed(2));
    totalRow.push('');
    totalRow.push('');
    totalRow.push('');
    totalRow.push(totalSalvage.toFixed(2));
    for (const y of years) {
        totalRow.push(yearTotals[y].toFixed(2));
    }
    totalRow.push(totalBudgetDepr.toFixed(2));
    totalRow.push('');
    
    csv += totalRow.join(',') + '\r\n';
    
    downloadFile(csv, `折旧测算明细_${budgetY}年度.csv`, 'text/csv;charset=utf-8');
}

function exportAll() {
    if (state.assets.length === 0) {
        alert('暂无资产数据可导出');
        return;
    }
    
    let csv = '\ufeff';
    csv += '资产清单\r\n';
    csv += `导出时间,${new Date().toLocaleString('zh-CN')}\r\n`;
    csv += `资产总数,${state.assets.length} 项\r\n`;
    csv += '\r\n';
    
    const headers = ['序号', '资产名称', '资产类别', '使用部门', '购置金额(元)', '使用年限(年)', '启用日期', '残值率(%)', '残值(元)', '备注'];
    csv += headers.join(',') + '\r\n';
    
    let totalValue = 0;
    let totalSalvage = 0;
    
    state.assets.forEach((asset, idx) => {
        const row = [];
        row.push(idx + 1);
        row.push(`"${(asset.name || '').replace(/"/g, '""')}"`);
        row.push(`"${(asset.category || '').replace(/"/g, '""')}"`);
        row.push(`"${(asset.department || '').replace(/"/g, '""')}"`);
        row.push(Number(asset.value).toFixed(2));
        row.push(asset.years);
        row.push(asset.startDate || '');
        row.push(Number(asset.salvage).toFixed(2));
        const salvageVal = asset.value * asset.salvage / 100;
        row.push(salvageVal.toFixed(2));
        row.push(`"${(asset.remark || '').replace(/"/g, '""')}"`);
        
        csv += row.join(',') + '\r\n';
        totalValue += Number(asset.value);
        totalSalvage += salvageVal;
    });
    
    csv += '\r\n';
    
    const totalRow = ['', '合计', '', '', totalValue.toFixed(2), '', '', '', totalSalvage.toFixed(2), ''];
    csv += totalRow.join(',') + '\r\n';
    
    downloadFile(csv, `资产清单_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ========== 本地存储 ==========
function initStorage() {
    document.getElementById('btnSaveParams').addEventListener('click', saveParams);
    document.getElementById('btnLoadParams').addEventListener('click', loadParams);
    
    loadSchemesFromStorage();
}

function saveParams() {
    updateParamsFromUI();
    localStorage.setItem('depr_calc_params', JSON.stringify(state.params));
    localStorage.setItem('depr_calc_presets', JSON.stringify(getPresetsData()));
    alert('参数已保存到本地');
}

function loadParams() {
    const paramsStr = localStorage.getItem('depr_calc_params');
    const presetsStr = localStorage.getItem('depr_calc_presets');
    
    if (paramsStr) {
        try {
            state.params = JSON.parse(paramsStr);
            updateParamsToUI();
        } catch (e) {
            console.error('加载参数失败', e);
        }
    }
    
    if (presetsStr) {
        try {
            const presets = JSON.parse(presetsStr);
            setPresetsData(presets);
        } catch (e) {
            console.error('加载预设失败', e);
        }
    }
    
    alert('参数已从本地加载');
}

function getPresetsData() {
    const presets = {};
    document.querySelectorAll('.preset-years').forEach(input => {
        presets[input.dataset.category] = input.value;
    });
    return presets;
}

function setPresetsData(presets) {
    document.querySelectorAll('.preset-years').forEach(input => {
        if (presets[input.dataset.category] !== undefined) {
            input.value = presets[input.dataset.category];
        }
    });
}

function saveSchemesToStorage() {
    localStorage.setItem('depr_calc_schemes', JSON.stringify(state.schemes));
}

function loadSchemesFromStorage() {
    const schemesStr = localStorage.getItem('depr_calc_schemes');
    if (schemesStr) {
        try {
            state.schemes = JSON.parse(schemesStr);
        } catch (e) {
            console.error('加载方案失败', e);
        }
    }
}

// ========== 工具函数 ==========
function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function formatMoney(value) {
    if (value === null || value === undefined || isNaN(value)) return '0.00';
    return Number(value).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getMethodName(method) {
    const map = {
        'straight': '平均年限法',
        'double': '双倍余额递减法',
        'sumyears': '年数总和法'
    };
    return map[method] || method;
}

function switchToTab(tabId) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    tabBtns.forEach(b => b.classList.remove('active'));
    tabPanes.forEach(p => p.classList.remove('active'));
    
    const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
    const pane = document.getElementById('tab-' + tabId);
    
    if (btn) btn.classList.add('active');
    if (pane) pane.classList.add('active');
}

function updateParamsToUI() {
    const p = state.params;
    
    const radios = document.querySelectorAll('input[name="deprMethod"]');
    radios.forEach(r => {
        r.checked = r.value === p.method;
    });
    
    document.getElementById('calcStartYear').value = p.calcStartYear;
    document.getElementById('calcYears').value = p.calcYears;
    document.getElementById('budgetYear').value = p.budgetYear;
    document.getElementById('defaultYears').value = p.defaultYears;
    document.getElementById('defaultSalvage').value = p.defaultSalvage;
    document.getElementById('warnMonths').value = p.warnMonths;
    document.getElementById('warnEnable').checked = p.warnEnable;
}

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', () => {
    const thisYear = new Date().getFullYear();
    
    state.params.calcStartYear = thisYear;
    state.params.budgetYear = thisYear + 1;
    
    document.getElementById('calcStartYear').value = thisYear;
    document.getElementById('budgetYear').value = thisYear + 1;
    document.getElementById('batchDate').value = `${thisYear}-01-01`;
    
    initTabs();
    initImportTab();
    initParamsTab();
    initResultTab();
    initCompareTab();
    initExport();
    initStorage();
});
