document.addEventListener('DOMContentLoaded', () => {

    // === データ管理定数と変数 ===
    const STORAGE_LIST_KEY = 'shinobigami-chars';
    const STORAGE_CURRENT_KEY = 'shinobigami-current-id';
    let appData = {}; // { id: { data... }, id2: { data... } }
    let currentCharacterId = null;

    function generateUUID() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    function initStorage() {
        const rawData = localStorage.getItem(STORAGE_LIST_KEY);
        if (rawData) {
            try { appData = JSON.parse(rawData); } catch (e) { appData = {}; }
        } else {
            appData = {};
        }

        // 移行処理: 旧フォーマットのデータがあれば新構造に取り込む
        const legacyDataRaw = localStorage.getItem('shinobigami_char_data');
        if (legacyDataRaw) {
            try {
                const legacyData = JSON.parse(legacyDataRaw);
                if (legacyData && Object.keys(legacyData).length > 0) {
                    const id = generateUUID();
                    appData[id] = legacyData;
                    localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(appData));
                    localStorage.removeItem('shinobigami_char_data');
                    localStorage.setItem(STORAGE_CURRENT_KEY, id);
                }
            } catch (e) { }
        }
    }

    // === View 管理と画面推移 ===
    const topView = document.getElementById('top-view');
    const sheetView = document.getElementById('sheet-view');

    function showTopPage() {
        autoSave();
        currentCharacterId = null;
        localStorage.setItem(STORAGE_CURRENT_KEY, '');
        topView.classList.remove('hidden');
        sheetView.classList.add('hidden');
        renderCharacterList();
    }

    function showSheetPage(id) {
        currentCharacterId = id;
        localStorage.setItem(STORAGE_CURRENT_KEY, id);
        topView.classList.add('hidden');
        sheetView.classList.remove('hidden');
        loadCharacterData(id);
    }

    function loadCharacterData(id) {
        clearForm();
        if (appData[id]) {
            setFormData(appData[id]);
        }
    }

    function renderCharacterList() {
        const listContainer = document.getElementById('character-list');
        listContainer.innerHTML = '';

        const ids = Object.keys(appData);

        if (ids.length === 0) {
            listContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">データがありません。「新規キャラクター作成」から始めましょう。</div>`;
            return;
        }

        ids.forEach(id => {
            const char = appData[id];
            const name = (char.basic && char.basic.name) ? char.basic.name : '名称未設定';
            const ryuha = (char.basic && char.basic.ryuha) ? char.basic.ryuha : '流派未設定';
            const imgObj = (char.basic && char.basic.image) ? `<img src="${char.basic.image}" alt="img">` : `<span>No Image</span>`;

            const card = document.createElement('div');
            card.className = 'char-card';
            card.innerHTML = `
                <div class="char-card-img">${imgObj}</div>
                <div class="char-card-name">${name}</div>
                <div class="char-card-info">${ryuha}</div>
                <div class="char-card-actions">
                    <button class="btn btn-small btn-primary btn-edit">📝 編集</button>
                    <button class="btn btn-small btn-delete btn-danger btn-remove">🗑 削除</button>
                </div>
            `;

            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('btn-remove')) {
                    showSheetPage(id);
                }
            });

            card.querySelector('.btn-edit').addEventListener('click', (e) => {
                e.stopPropagation();
                showSheetPage(id);
            });

            card.querySelector('.btn-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`「${name}」を本当に削除しますか？`)) {
                    delete appData[id];
                    localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(appData));
                    if (currentCharacterId === id) {
                        currentCharacterId = null;
                        localStorage.setItem(STORAGE_CURRENT_KEY, '');
                    }
                    renderCharacterList();
                }
            });

            listContainer.appendChild(card);
        });
    }

    // === 動的テーブルの初期化 ===

    const ninpouTableBody = document.querySelector('#ninpou-table tbody');
    const characterTableBody = document.querySelector('#character-table tbody');

    // 忍法行の追加
    function addNinpouRow(data = {}) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="n-name" placeholder="忍法名" value="${data.name || ''}"></td>
            <td><input type="text" class="n-type" placeholder="攻/サ/装" value="${data.type || ''}" style="width: 60px;"></td>
            <td><input type="text" class="n-skill" placeholder="指定特技" value="${data.skill || ''}"></td>
            <td><input type="text" class="n-range" placeholder="間合" value="${data.range || ''}" style="width: 50px;"></td>
            <td><input type="text" class="n-cost" placeholder="コスト" value="${data.cost || ''}" style="width: 50px;"></td>
            <td><textarea class="n-effect" placeholder="効果" rows="1">${data.effect || ''}</textarea></td>
            <td><button class="btn-delete" title="削除">✕</button></td>
        `;
        // 削除ボタンのイベント
        tr.querySelector('.btn-delete').addEventListener('click', () => {
            tr.remove();
            autoSave();
        });
        ninpouTableBody.appendChild(tr);
    }

    // 人物行の追加
    function addCharacterRow(data = {}) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="c-name" placeholder="キャラクター名" value="${data.name || ''}"></td>
            <td>
                <label class="custom-checkbox"><input type="checkbox" class="c-loc" ${data.loc ? 'checked' : ''}> 居所</label>
            </td>
            <td>
                <label class="custom-checkbox"><input type="checkbox" class="c-sec" ${data.sec ? 'checked' : ''}> 秘密</label>
            </td>
            <td>
                <label class="custom-checkbox"><input type="checkbox" class="c-ougi" ${data.ougi ? 'checked' : ''}> 奥義</label>
            </td>
            <td>
                <div style="display:flex; align-items:center; gap:4px;">
                    <select class="c-emo-type" style="width:60px; padding:4px;">
                        <option value="+" ${data.emoType === '+' ? 'selected' : ''}>+</option>
                        <option value="-" ${data.emoType === '-' ? 'selected' : ''}>-</option>
                    </select>
                    <input type="text" class="c-emo" placeholder="感情" value="${data.emo || ''}">
                </div>
            </td>
            <td><button class="btn-delete" title="削除">✕</button></td>
        `;
        tr.querySelector('.btn-delete').addEventListener('click', () => {
            tr.remove();
            autoSave();
        });
        characterTableBody.appendChild(tr);
    }

    // 追加ボタンのイベント
    document.getElementById('add-ninpou').addEventListener('click', () => addNinpouRow());
    document.getElementById('add-character').addEventListener('click', () => addCharacterRow());

    // カスタムメモの追加
    const memoContainer = document.getElementById('memo-container');
    let activeMemoCard = null; // 現在設定モーダルを開いているメモ

    function renderMemoContent(div, data) {
        const contentArea = div.querySelector('.details-content');
        if (data.isLocked && !data.isUnlockedLocally) {
            // パスワードがかかっていて未解除の場合
            contentArea.innerHTML = `
                <div class="memo-locked-content">
                    <div class="lock-icon">🔒</div>
                    <div class="question-text">${data.question || 'このメモはロックされています'}</div>
                    <div class="unlock-wrapper">
                        <input type="password" class="unlock-pw-input" placeholder="パスワードを入力">
                        <button class="btn btn-primary btn-unlock">解除</button>
                    </div>
                </div>
            `;
            const unlockBtn = contentArea.querySelector('.btn-unlock');
            const pwInput = contentArea.querySelector('.unlock-pw-input');

            const handleUnlock = () => {
                if (pwInput.value === data.password) {
                    data.isUnlockedLocally = true;
                    div.dataset.memoData = JSON.stringify(data);
                    renderMemoContent(div, data); // 再描画
                } else {
                    alert('パスワードが間違っています。');
                }
            };
            unlockBtn.addEventListener('click', handleUnlock);
            pwInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') { e.preventDefault(); handleUnlock(); }
            });
        } else {
            // 解除済み、もしくはパスワードなしの場合
            contentArea.innerHTML = `
                <textarea class="memo-content-textarea m-content" placeholder="メモの内容" rows="3">${data.content || ''}</textarea>
            `;
            const textarea = contentArea.querySelector('textarea');
            textarea.addEventListener('input', () => {
                data.content = textarea.value;
                div.dataset.memoData = JSON.stringify(data);
                autoSave();
            });
        }
    }

    function addMemoCard(data = {}) {
        const div = document.createElement('details');
        div.className = 'memo-card';
        div.draggable = true;
        div.open = true; // デフォルトで開いておく

        // メモの内部データを保持
        const memoData = {
            title: data.title || '新しいメモ',
            content: data.content || '',
            isLocked: data.isLocked || false,
            password: data.password || '',
            question: data.question || '',
            isUnlockedLocally: data.isUnlockedLocally || false // セッション中の解除フラグ
        };
        div.dataset.memoData = JSON.stringify(memoData);

        div.innerHTML = `
            <summary class="memo-header toggle-summary">
                <div style="display: flex; align-items: center; gap: 8px; flex-grow: 1;">
                    <span class="drag-handle" title="ドラッグで並び替え">≡</span>
                    <span class="toggle-icon">▼</span>
                    <span class="m-title-display" style="font-weight: bold; font-size: 1.1rem; color: white;">${memoData.title}</span>
                </div>
                <button class="btn-icon btn-settings" title="⚙設定">⚙ 設定</button>
            </summary>
            <div class="details-content" style="margin-top: 12px; display: flex; flex-direction: column;">
            </div>
        `;

        // ドラッグ＆ドロップイベント
        div.addEventListener('dragstart', (e) => {
            div.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });
        div.addEventListener('dragend', () => {
            div.classList.remove('dragging');
            autoSave();
        });

        // 設定ボタン
        div.querySelector('.btn-settings').addEventListener('click', (e) => {
            e.preventDefault();
            openMemoModal(div);
        });

        // 描画
        renderMemoContent(div, memoData);
        memoContainer.appendChild(div);
    }

    // ドラッグ＆ドロップコンテナのイベント
    memoContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        const afterElement = getDragAfterElement(memoContainer, e.clientY);
        const dragging = document.querySelector('.dragging');
        if (dragging) {
            if (afterElement == null) {
                memoContainer.appendChild(dragging);
            } else {
                memoContainer.insertBefore(dragging, afterElement);
            }
        }
    });

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.memo-card:not(.dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    // === モーダルの処理 ===
    const memoModal = document.getElementById('memo-modal');
    const modalTitle = document.getElementById('modal-memo-title');
    const modalHasPw = document.getElementById('modal-memo-has-pw');
    const pwFields = document.getElementById('pw-fields');
    const modalQuestion = document.getElementById('modal-memo-question');
    const modalPassword = document.getElementById('modal-memo-password');

    function openMemoModal(cardDiv) {
        activeMemoCard = cardDiv;
        const data = JSON.parse(cardDiv.dataset.memoData);

        modalTitle.value = data.title;
        modalHasPw.checked = data.isLocked;
        modalQuestion.value = data.question;
        modalPassword.value = data.password;

        if (data.isLocked) {
            pwFields.classList.remove('hidden');
        } else {
            pwFields.classList.add('hidden');
        }

        memoModal.classList.remove('hidden');
    }

    function closeMemoModal() {
        memoModal.classList.add('hidden');
        activeMemoCard = null;
    }

    modalHasPw.addEventListener('change', () => {
        if (modalHasPw.checked) {
            pwFields.classList.remove('hidden');
        } else {
            pwFields.classList.add('hidden');
        }
    });

    document.getElementById('modal-close').addEventListener('click', closeMemoModal);
    document.getElementById('modal-cancel').addEventListener('click', closeMemoModal);
    document.getElementById('modal-delete').addEventListener('click', () => {
        if (activeMemoCard) {
            activeMemoCard.remove();
            autoSave();
            closeMemoModal();
        }
    });

    document.getElementById('modal-save').addEventListener('click', () => {
        if (!activeMemoCard) return;
        const data = JSON.parse(activeMemoCard.dataset.memoData);

        data.title = modalTitle.value || '新しいメモ';
        data.isLocked = modalHasPw.checked;
        if (data.isLocked) {
            data.question = modalQuestion.value;
            data.password = modalPassword.value;
            // パスワード設定が変わったらロックし直す（一時的な措置）
            data.isUnlockedLocally = false;
        } else {
            data.question = '';
            data.password = '';
            data.isUnlockedLocally = true;
        }

        activeMemoCard.dataset.memoData = JSON.stringify(data);
        activeMemoCard.querySelector('.m-title-display').textContent = data.title;
        renderMemoContent(activeMemoCard, data);

        autoSave();
        closeMemoModal();
    });
    document.getElementById('add-memo').addEventListener('click', () => {
        addMemoCard();
        autoSave();
    });

    // アイテムカウンターのイベント
    document.querySelectorAll('.item-counter').forEach(counter => {
        const input = counter.querySelector('input');
        const btnMinus = counter.querySelector('.minus');
        const btnPlus = counter.querySelector('.plus');

        btnMinus.addEventListener('click', () => {
            let val = parseInt(input.value) || 0;
            if (val > parseInt(input.min)) { input.value = val - 1; autoSave(); }
        });
        btnPlus.addEventListener('click', () => {
            let val = parseInt(input.value) || 0;
            if (val < parseInt(input.max)) { input.value = val + 1; autoSave(); }
        });
    });

    // === 特技表プロット（HP、特技、ギャップ）ロジック ===

    // 特技セルのクリック
    document.querySelectorAll('.skill-cell').forEach(cell => {
        cell.addEventListener('click', () => {
            cell.classList.toggle('acquired');
            autoSave();
        });
    });

    // ギャップセルのクリック
    document.querySelectorAll('.gap-cell').forEach(cell => {
        cell.addEventListener('click', () => {
            cell.classList.toggle('filled');
            autoSave();
        });
    });

    // 生命力スロット関連
    const hpTotalDisplay = document.getElementById('hp-total-display');
    const additionalHpContainer = document.getElementById('additional-hp-slots');

    // 現在の残り生命力を計算して表示
    function updateHpDisplay() {
        const allSlots = document.querySelectorAll('.hp-slot');
        const damagedSlots = document.querySelectorAll('.hp-slot.damaged');
        const remaining = allSlots.length - damagedSlots.length;
        hpTotalDisplay.textContent = remaining;
    }

    // HPスロットのクリックイベント（委譲）
    document.body.addEventListener('click', (e) => {
        if (e.target.classList.contains('hp-slot')) {
            e.target.classList.toggle('damaged');
            updateHpDisplay();
            autoSave();
        }
    });

    // 追加スロットを増やす
    function addBonusHpSlot() {
        const slot = document.createElement('div');
        slot.className = 'hp-slot bonus-hp';
        slot.title = '追加の生命力';
        slot.dataset.hpType = 'bonus';
        additionalHpContainer.appendChild(slot);
        updateHpDisplay();
        autoSave();
    }

    // 追加スロットを減らす
    function removeBonusHpSlot() {
        const slots = additionalHpContainer.querySelectorAll('.bonus-hp');
        if (slots.length > 0) {
            slots[slots.length - 1].remove();
            updateHpDisplay();
            autoSave();
        }
    }

    document.getElementById('add-bonus-hp').addEventListener('click', addBonusHpSlot);
    document.getElementById('remove-bonus-hp').addEventListener('click', removeBonusHpSlot);

    // === 画像処理ロジック ===
    const imageUpload = document.getElementById('char-image-upload');
    const imagePreviewArea = document.getElementById('image-preview-area');
    let currentImageData = '';

    function renderImagePreview() {
        if (currentImageData) {
            imagePreviewArea.innerHTML = `<img src="${currentImageData}" alt="Character">`;
        } else {
            imagePreviewArea.innerHTML = `<span>画像を選択</span>`;
        }
    }

    imageUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                // 画像を圧縮（自動リサイズしてBase64化）
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 600;
                const MAX_HEIGHT = 600;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // JPEG形式で保存 (画質0.85)
                currentImageData = canvas.toDataURL('image/jpeg', 0.85);
                renderImagePreview();
                autoSave();
            }
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
        e.target.value = ''; // Reset so same file can be chosen again if cleared
    });

    document.getElementById('btn-image-clear').addEventListener('click', () => {
        currentImageData = '';
        renderImagePreview();
        autoSave();
    });

    // === データ処理ロジック ===

    // 画面の全データをオブジェクトとして取得
    function getFormData() {
        // 特技の取得
        const acquiredSkills = [];
        document.querySelectorAll('.skill-cell.acquired').forEach(cell => {
            acquiredSkills.push(cell.dataset.skill);
        });

        // ギャップの取得
        const filledGaps = [];
        const gaps = document.querySelectorAll('.gap-cell');
        gaps.forEach((cell, index) => {
            if (cell.classList.contains('filled')) {
                filledGaps.push(index);
            }
        });

        // ダメージスロットの取得
        const damagedBaseHp = [];
        document.querySelectorAll('.base-hp.damaged').forEach(slot => {
            damagedBaseHp.push(slot.dataset.hpIndex);
        });

        // 追加のHP数とダメージ数
        const allBonusSlots = document.querySelectorAll('.bonus-hp');
        const damagedBonusSlots = document.querySelectorAll('.bonus-hp.damaged');

        const data = {
            basic: {
                name: document.getElementById('char-name').value,
                memo: document.getElementById('char-memo').value,
                image: currentImageData,
                age: document.getElementById('char-age').value,
                sex: document.getElementById('char-sex').value,
                ryuha: document.getElementById('char-ryuha').value,
                rank: document.getElementById('char-rank').value,
                ryugi: document.getElementById('char-ryugi').value,
                face: document.getElementById('char-face').value,
                belief: document.getElementById('char-belief').value,
                merit: document.getElementById('char-merit').value,
                background: document.getElementById('char-background').value
            },
            skillsGrid: {
                acquired: acquiredSkills,
                filledGaps: filledGaps
            },
            hpManager: {
                damagedBase: damagedBaseHp,
                bonusTotal: allBonusSlots.length,
                bonusDamaged: damagedBonusSlots.length
            },
            ninpou: Array.from(document.querySelectorAll('#ninpou-table tbody tr')).map(tr => ({
                name: tr.querySelector('.n-name').value,
                type: tr.querySelector('.n-type').value,
                skill: tr.querySelector('.n-skill').value,
                range: tr.querySelector('.n-range').value,
                cost: tr.querySelector('.n-cost').value,
                effect: tr.querySelector('.n-effect').value
            })),
            characters: Array.from(document.querySelectorAll('#character-table tbody tr')).map(tr => ({
                name: tr.querySelector('.c-name').value,
                loc: tr.querySelector('.c-loc').checked,
                sec: tr.querySelector('.c-sec').checked,
                ougi: tr.querySelector('.c-ougi').checked,
                emoType: tr.querySelector('.c-emo-type').value,
                emo: tr.querySelector('.c-emo').value
            })),
            ougi: Array.from(document.querySelectorAll('.ougi-item')).map(div => ({
                name: div.querySelector('.ougi-name').value,
                skill: div.querySelector('.ougi-skill').value,
                effect: div.querySelector('.ougi-effect').value
            })),
            items: {
                hyoro: document.querySelector('input[data-item="hyoro"]').value,
                jintsu: document.querySelector('input[data-item="jintsu"]').value,
                tonko: document.querySelector('input[data-item="tonko"]').value
            },
            memos: Array.from(document.querySelectorAll('.memo-card')).map(card => {
                const data = JSON.parse(card.dataset.memoData);
                return {
                    title: data.title,
                    content: data.content,
                    isLocked: data.isLocked,
                    password: data.password,
                    question: data.question
                };
            })
        };
        return data;
    }

    // オブジェクトのデータを画面に反映
    function setFormData(data) {
        if (!data) return;

        if (data.basic) {
            document.getElementById('char-name').value = data.basic.name || '';
            document.getElementById('char-memo').value = data.basic.memo || '';
            currentImageData = data.basic.image || '';
            renderImagePreview();
            document.getElementById('char-age').value = data.basic.age || '';
            document.getElementById('char-sex').value = data.basic.sex || '';
            document.getElementById('char-ryuha').value = data.basic.ryuha || '';
            document.getElementById('char-rank').value = data.basic.rank || '';
            document.getElementById('char-ryugi').value = data.basic.ryugi || '';
            document.getElementById('char-face').value = data.basic.face || '';
            document.getElementById('char-belief').value = data.basic.belief || '';
            document.getElementById('char-merit').value = data.basic.merit || '';
            document.getElementById('char-background').value = data.basic.background || '';
        }

        // 過去バージョンの補完のため stats オブジェクトがあればパース（ここは新規版では使わないが互換性維持のため）
        // === Grid UI 反映 ===

        // 特技の反映
        document.querySelectorAll('.skill-cell').forEach(cell => cell.classList.remove('acquired'));
        if (data.skillsGrid && Array.isArray(data.skillsGrid.acquired)) {
            data.skillsGrid.acquired.forEach(skillName => {
                const cell = document.querySelector(`.skill-cell[data-skill="${skillName}"]`);
                if (cell) cell.classList.add('acquired');
            });
        }

        // ギャップの反映
        document.querySelectorAll('.gap-cell').forEach(cell => cell.classList.remove('filled'));
        if (data.skillsGrid && Array.isArray(data.skillsGrid.filledGaps)) {
            const gaps = document.querySelectorAll('.gap-cell');
            data.skillsGrid.filledGaps.forEach(index => {
                if (gaps[index]) gaps[index].classList.add('filled');
            });
        }

        // HPマネージャーの反映
        if (data.hpManager) {
            // ベースHP
            document.querySelectorAll('.base-hp').forEach(slot => slot.classList.remove('damaged'));
            if (Array.isArray(data.hpManager.damagedBase)) {
                data.hpManager.damagedBase.forEach(hpIndex => {
                    const slot = document.querySelector(`.base-hp[data-hp-index="${hpIndex}"]`);
                    if (slot) slot.classList.add('damaged');
                });
            }

            // ボーナスHP
            additionalHpContainer.innerHTML = `
                <button id="add-bonus-hp" class="btn btn-small" title="追加の生命力スロットを増やす">+</button>
                <button id="remove-bonus-hp" class="btn btn-small btn-secondary" title="追加の生命力スロットを減らす">-</button>
            `;
            // イベントリスナは委譲してるので不要だが、ボタンは消して再生成したのでリスナ再登録
            document.getElementById('add-bonus-hp').addEventListener('click', addBonusHpSlot);
            document.getElementById('remove-bonus-hp').addEventListener('click', removeBonusHpSlot);

            const bonusTotal = data.hpManager.bonusTotal || 0;
            const bonusDamaged = data.hpManager.bonusDamaged || 0;
            for (let i = 0; i < bonusTotal; i++) {
                const slot = document.createElement('div');
                slot.className = 'hp-slot bonus-hp';
                if (i < bonusDamaged) {
                    slot.classList.add('damaged');
                }
                slot.title = '追加の生命力';
                slot.dataset.hpType = 'bonus';
                additionalHpContainer.appendChild(slot);
            }
        }
        updateHpDisplay();


        if (data.ninpou) {
            ninpouTableBody.innerHTML = '';
            data.ninpou.forEach(item => addNinpouRow(item));
        }

        if (data.characters) {
            characterTableBody.innerHTML = '';
            data.characters.forEach(item => addCharacterRow(item));
        }

        if (data.ougi) {
            const ougiItems = document.querySelectorAll('.ougi-item');
            data.ougi.forEach((item, index) => {
                if (ougiItems[index]) {
                    ougiItems[index].querySelector('.ougi-name').value = item.name || '';
                    ougiItems[index].querySelector('.ougi-skill').value = item.skill || '';
                    ougiItems[index].querySelector('.ougi-effect').value = item.effect || '';
                }
            });
        }

        if (data.items) {
            document.querySelector('input[data-item="hyoro"]').value = data.items.hyoro || 0;
            document.querySelector('input[data-item="jintsu"]').value = data.items.jintsu || 0;
            document.querySelector('input[data-item="tonko"]').value = data.items.tonko || 0;
        }

        if (data.memos) {
            memoContainer.innerHTML = '';
            data.memos.forEach(memo => addMemoCard(memo));
        }

        showToast('データを読み込みました');
    }

    function clearForm() {
        document.querySelectorAll('#sheet-view input[type="text"], #sheet-view input[type="number"], #sheet-view textarea').forEach(el => el.value = '');
        document.querySelectorAll('#sheet-view input[type="checkbox"]').forEach(el => el.checked = false);

        currentImageData = '';
        const previewArea = document.getElementById('image-preview-area');
        if (previewArea) previewArea.innerHTML = `<span>画像を選択</span>`;

        document.querySelectorAll('.skill-cell').forEach(cell => cell.classList.remove('acquired'));
        document.querySelectorAll('.gap-cell').forEach(cell => cell.classList.remove('filled'));
        document.querySelectorAll('.base-hp').forEach(slot => slot.classList.remove('damaged'));
        const additionalHpContainer = document.getElementById('additional-hp-container');
        if (additionalHpContainer) {
            additionalHpContainer.innerHTML = `
                <button id="add-bonus-hp" class="btn btn-small" title="追加の生命力スロットを増やす">+</button>
                <button id="remove-bonus-hp" class="btn btn-small btn-secondary" title="追加の生命力スロットを減らす">-</button>
            `;
            document.getElementById('add-bonus-hp').addEventListener('click', addBonusHpSlot);
            document.getElementById('remove-bonus-hp').addEventListener('click', removeBonusHpSlot);
        }
        ninpouTableBody.innerHTML = '';
        characterTableBody.innerHTML = '';
        memoContainer.innerHTML = '';

        document.querySelectorAll('.ougi-item').forEach(item => {
            item.querySelector('.ougi-name').value = '';
            item.querySelector('.ougi-skill').value = '';
            item.querySelector('.ougi-effect').value = '';
        });

        document.querySelectorAll('.item-count').forEach(el => el.value = 0);
        updateHpDisplay();
    }

    // === 保存・読み込みイベント ===

    const STORAGE_KEY = 'shinobigami_char_data';

    // ローカルストレージに保存
    function saveToLocal() {
        const data = getFormData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        showToast('ブラウザに保存しました');
    }

    // ローカルストレージから読み込み
    function loadFromLocal() {
        const json = localStorage.getItem(STORAGE_KEY);
        if (json) {
            try {
                const data = JSON.parse(json);
                setFormData(data);
            } catch (e) {
                console.error("データの読み込みに失敗しました", e);
            }
        } else {
            // 初期状態で行を少し追加しておく
            addNinpouRow({ name: '接近戦攻撃', type: '攻', range: '1', cost: 'なし', effect: '接近戦ダメージを1点与える' });
            addNinpouRow();
            addNinpouRow();
            addCharacterRow();
            addCharacterRow();
            updateHpDisplay();
        }
    }

    // 自動保存（入力が変更されたら保存）
    function autoSave() {
        if (!currentCharacterId) return; // トップページにいる時は保存しない
        const data = getFormData();
        appData[currentCharacterId] = data;
        localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(appData));
    }

    // JSONとしてエクスポート
    function exportJSON() {
        if (!currentCharacterId) return;
        const data = getFormData();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const name = data.basic.name || 'シノビガミ_キャラ';

        const a = document.createElement('a');
        a.href = url;
        a.download = `${name}.json`;
        a.click();

        URL.revokeObjectURL(url);
    }

    // 個別シートでのJSON読み込み
    function importJSON(event) {
        if (!currentCharacterId) return;
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                setFormData(data);
                autoSave();
                showToast('インポートしました');
            } catch (err) {
                alert('ファイルの形式が正しくありません。');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    // トップページでのJSON取り込み（新規追加）
    document.getElementById('file-import-top').addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                const newId = generateUUID();
                appData[newId] = data;
                localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(appData));
                renderCharacterList();
                showToast('キャラクターを追加しました');
            } catch (err) {
                alert('ファイルの形式が正しくありません。');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    });

    // トースト通知
    function showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 500);
        }, 2500);
    }

    // イベントリスナーの登録
    document.getElementById('btn-export').addEventListener('click', exportJSON);
    document.getElementById('btn-import').addEventListener('change', importJSON);

    // 入力変更時に自動保存をトリガー（input, textarea, selectの全要素）
    document.body.addEventListener('input', (e) => {
        if (e.target.closest('#sheet-view')) autoSave();
    });
    document.body.addEventListener('change', (e) => {
        if (e.target.closest('#sheet-view')) autoSave();
    });

    // === 初期化とルーティング実行 ===
    initStorage();

    document.getElementById('btn-create-new').addEventListener('click', () => {
        const newId = generateUUID();
        // 初期状態を生成してセット（例：アビリティやHPの初期値があればここで）
        appData[newId] = {};
        localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(appData));
        showSheetPage(newId);
        // 新規作成時は少し行を足す
        addNinpouRow({ name: '接近戦攻撃', type: '攻', range: '1', cost: 'なし', effect: '接近戦ダメージを1点与える' });
        addNinpouRow();
        addNinpouRow();
        addCharacterRow();
        addCharacterRow();
        updateHpDisplay();
    });

    document.getElementById('btn-back-to-top').addEventListener('click', () => {
        showTopPage();
    });

    // 読み込み時、前回開いていたキャラがあればそのシートへ、無ければトップへ
    const lastId = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (lastId && appData[lastId]) {
        showSheetPage(lastId);
    } else {
        showTopPage();
    }
});
