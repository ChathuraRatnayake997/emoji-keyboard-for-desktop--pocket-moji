// We use JSDelivr CDN because it has the best CORS support for GitHub hosting
        const API_URL = 'https://cdn.jsdelivr.net/npm/unicode-emoji-json@0.6.0/data-by-group.json';
        
        let ALL_EMOJIS = [];
        let activeCategory = null;

        async function init() {
            try {
                const response = await fetch(API_URL);
                ALL_EMOJIS = await response.json();
                
                console.log('API Response:', ALL_EMOJIS);
                
                render(ALL_EMOJIS);
            } catch (err) {
                document.getElementById('emojiGrid').innerHTML = `
                    <div style="padding: 50px; text-align: center;">
                        <h2>Error Loading Data</h2>
                        <p>To view the full 3,700+ emojis, this file must be hosted on a server (like GitHub Pages).</p>
                    </div>`;
                console.error(err);
            }
        }

        function render(data) {
            const tabsContainer = document.getElementById('category-tabs');
            const emojiGrid = document.getElementById('emojiGrid');
            tabsContainer.innerHTML = '';
            emojiGrid.innerHTML = '';

            // Add "All" tab
            const allTab = document.createElement('div');
            allTab.className = 'tab-btn active';
            allTab.innerHTML = '✨';
            allTab.title = 'All Emojis';
            allTab.onclick = () => {
                // Update active tab
                document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
                allTab.classList.add('active');
                activeCategory = 'all';
                // Show all emojis
                showCategoryEmojis('all');
            };
            tabsContainer.appendChild(allTab);

            data.forEach((category, index) => {
                const categoryId = category.slug;
                const categoryName = category.name;
                const items = Array.isArray(category.emojis) ? category.emojis : [];

                if (items.length === 0) return;

                // Create category tab - using first emoji as tab icon
                const tab = document.createElement('div');
                tab.className = 'tab-btn';
                tab.innerHTML = items[0].emoji;
                tab.title = categoryName;
                tab.onclick = () => {
                    // Update active tab
                    document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    activeCategory = categoryId;
                    // Show only this category's emojis
                    showCategoryEmojis(categoryId);
                };
                tabsContainer.appendChild(tab);

                // Add emojis to grid with category data
                items.forEach(item => {
                    const emojiKey = document.createElement('div');
                    emojiKey.className = 'emoji-key';
                    emojiKey.innerHTML = item.emoji;
                    emojiKey.dataset.category = categoryId;
                    emojiKey.onclick = () => {
                        // Insert into editor
                        insertEmoji(item.emoji);
                    };
                    emojiGrid.appendChild(emojiKey);
                });
            });

            // Show all emojis by default
            activeCategory = 'all';
            showCategoryEmojis('all');
        }

        function showCategoryEmojis(categoryId) {
            const emojiKeys = document.querySelectorAll('.emoji-key');
            emojiKeys.forEach(key => {
                if (categoryId === 'all' || key.dataset.category === categoryId) {
                    key.style.display = 'flex';
                } else {
                    key.style.display = 'none';
                }
            });
        }

        function showToast(msg) {
            const t = document.getElementById('toast');
            t.innerText = msg;
            t.style.opacity = '1';
            setTimeout(() => {
                t.style.opacity = '0';
            }, 2000);
        }

        let lastEmojiPosition = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

        function insertEmoji(emoji) {
            const editor = document.getElementById('editor');
            const selection = window.getSelection();
            
            editor.focus();
            
            const editorRect = editor.getBoundingClientRect();
            
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                const rect = range.getBoundingClientRect();
                lastEmojiPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                
                const span = document.createElement('span');
                span.textContent = emoji;
                range.deleteContents();
                range.insertNode(span);
                range.setStartAfter(span);
                selection.removeAllRanges();
                selection.addRange(range);
                
                const charRect = span.getBoundingClientRect();
                lastEmojiPosition = { x: charRect.left + charRect.width / 2, y: charRect.top + charRect.height / 2 };
            } else {
                const span = document.createElement('span');
                span.textContent = emoji;
                
                if (editor.firstChild) {
                    editor.insertBefore(span, editor.firstChild);
                } else {
                    editor.appendChild(span);
                }
                
                const range = document.createRange();
                range.selectNodeContents(editor);
                range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range);
                
                const charRect = span.getBoundingClientRect();
                lastEmojiPosition = { x: charRect.left + charRect.width / 2, y: charRect.top + charRect.height / 2 };
            }
        }

        function clearPage() {
            const editor = document.getElementById('editor');
            
            // Ensure editor has focus
            editor.focus();
            
            const selection = window.getSelection();
            
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                
                if (range.collapsed) {
                    const container = range.startContainer;
                    const offset = range.startOffset;
                    
                    if (container === editor) {
                        if (offset > 0) {
                            const nodeToRemove = editor.childNodes[offset - 1];
                            if (nodeToRemove) {
                                nodeToRemove.remove();
                                const newRange = document.createRange();
                                newRange.setStart(editor, offset - 1);
                                newRange.collapse(true);
                                selection.removeAllRanges();
                                selection.addRange(newRange);
                            }
                        } else if (editor.childNodes.length > 0) {
                            // If at beginning of editor but there are child nodes, remove the last one
                            const lastNode = editor.childNodes[editor.childNodes.length - 1];
                            lastNode.remove();
                            const newRange = document.createRange();
                            newRange.setStart(editor, Math.max(0, editor.childNodes.length));
                            newRange.collapse(true);
                            selection.removeAllRanges();
                            selection.addRange(newRange);
                        }
                    } else if (container.nodeType === Node.TEXT_NODE) {
                        const parent = container.parentElement;
                        if (parent && parent.tagName === 'SPAN' && parent.parentElement === editor) {
                            const spanIndex = Array.from(editor.childNodes).indexOf(parent);
                            parent.remove();
                            const newRange = document.createRange();
                            newRange.setStart(editor, Math.max(0, spanIndex));
                            newRange.collapse(true);
                            selection.removeAllRanges();
                            selection.addRange(newRange);
                        } else {
                            const text = container.textContent;
                            let charLength = 1;
                            if (offset >= 2) {
                                const char = text[offset - 1];
                                if (char.charCodeAt(0) >= 0xD800 && char.charCodeAt(0) <= 0xDBFF) {
                                    charLength = 2;
                                }
                            }
                            if (offset >= charLength) {
                                const newText = text.substring(0, offset - charLength) + text.substring(offset);
                                container.textContent = newText;
                                const newRange = document.createRange();
                                newRange.setStart(container, offset - charLength);
                                newRange.collapse(true);
                                selection.removeAllRanges();
                                selection.addRange(newRange);
                            } else if (text.length > 0) {
                                // If at beginning of text node, remove the entire text node or its parent if it's a span
                                if (parent && parent.tagName === 'SPAN' && parent.parentElement === editor) {
                                    const spanIndex = Array.from(editor.childNodes).indexOf(parent);
                                    parent.remove();
                                    const newRange = document.createRange();
                                    newRange.setStart(editor, Math.max(0, spanIndex));
                                    newRange.collapse(true);
                                    selection.removeAllRanges();
                                    selection.addRange(newRange);
                                } else {
                                    container.textContent = '';
                                }
                            }
                        }
                    } else if (container.nodeType === Node.ELEMENT_NODE && container.tagName === 'SPAN' && container.parentElement === editor) {
                        const spanIndex = Array.from(editor.childNodes).indexOf(container);
                        container.remove();
                        const newRange = document.createRange();
                        newRange.setStart(editor, Math.max(0, spanIndex));
                        newRange.collapse(true);
                        selection.removeAllRanges();
                        selection.addRange(newRange);
                    }
                } else {
                    range.deleteContents();
                }
            } else if (editor.childNodes.length > 0) {
                // No selection but there are child nodes, remove the last one
                const lastNode = editor.childNodes[editor.childNodes.length - 1];
                lastNode.remove();
                const newRange = document.createRange();
                newRange.setStart(editor, Math.max(0, editor.childNodes.length));
                newRange.collapse(true);
                selection.removeAllRanges();
                selection.addRange(newRange);
            }
        }

        function copyPage() {
            const editor = document.getElementById('editor');
            const text = editor.textContent;
            
            if (!text) {
                return;
            }
            
            // Run the animation first
            createStamp();
            
            navigator.clipboard.writeText(text)
                .then(() => {
                    // No toast notification
                })
                .catch(() => {
                    // Silent error handling - clipboard permission denied is a browser security feature
                });
        }

        function createStamp() {
            const stamp = document.createElement('div');
            stamp.className = 'stamp animate-slam';
            
            const randRot = Math.random() * 60 - 30;
            stamp.style.setProperty('--rot', `${randRot}deg`);

            const editor = document.getElementById('editor');
            const editorRect = editor.getBoundingClientRect();
            const centerX = editorRect.left + editorRect.width / 2;
            const centerY = editorRect.top + editorRect.height / 2;
            stamp.style.left = `${centerX - 65}px`;
            stamp.style.top = `${centerY - 65}px`;

            stamp.innerHTML = `
                <span style="font-size:0.6rem">EMOJIES</span>
                <span style="font-size:1.4rem">COPIED</span>
                <span style="font-size:0.5rem">${new Date().toLocaleTimeString()}</span>
            `;

            document.body.appendChild(stamp);

            for(let i=0; i<8; i++) {
                const splatter = document.createElement('div');
                splatter.className = 'splatter';
                const size = Math.random() * 5 + 3;
                splatter.style.width = size + 'px';
                splatter.style.height = size + 'px';
                splatter.style.left = `${centerX}px`;
                splatter.style.top = `${centerY}px`;
                
                document.body.appendChild(splatter);

                const angle = Math.random() * Math.PI * 2;
                const dist = Math.random() * 80 + 40;
                const tx = Math.cos(angle) * dist;
                const ty = Math.sin(angle) * dist;

                splatter.animate([
                    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
                    { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
                ], {
                    duration: 400,
                    easing: 'ease-out'
                });

                setTimeout(() => splatter.remove(), 400);
            }

            document.body.classList.remove('shake');
            void document.body.offsetWidth;
            document.body.classList.add('shake');

            setTimeout(() => {
                stamp.remove();
            }, 800);
        }

        // Search functionality
        document.getElementById('search-bar').addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const emojiKeys = document.querySelectorAll('.emoji-key');
            
            emojiKeys.forEach(key => {
                const emoji = key.textContent;
                // Find the emoji object to get its name
                let found = false;
                ALL_EMOJIS.forEach(category => {
                    category.emojis.forEach(item => {
                        if (item.emoji === emoji && item.name.toLowerCase().includes(term)) {
                            found = true;
                        }
                    });
                });
                
                if (found) {
                    key.style.display = 'flex';
                } else {
                    key.style.display = 'none';
                }
            });
        });

        init();

        // FAB Functions
        const card = document.getElementById('fabCard');

        function toggleFab(e) {
            if (e) e.stopPropagation();
            if (!card.classList.contains('expanded')) {
                card.classList.add('expanded');
            }
        }

        function closeFab(event) {
            if (event) event.stopPropagation();
            card.classList.remove('expanded');
        }

        function switchTab(event, tabId) {
            if (event) event.stopPropagation();
            document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
            if (event && event.target) event.target.classList.add('active');
            document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
            document.getElementById(tabId).classList.add('active');
        }

        document.addEventListener('click', (e) => {
            if (!card.contains(e.target) && card.classList.contains('expanded')) {
                card.classList.remove('expanded');
            }
        });

        document.addEventListener('touchend', (e) => {
            if (!card.contains(e.target) && card.classList.contains('expanded')) {
                card.classList.remove('expanded');
            }
        });