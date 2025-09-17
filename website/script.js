/* FILE: script.js */
// Simple interactive behaviour + localStorage persistence
(function(){
  const teamToggle = document.getElementById('teamToggle');
  const teamDropdown = document.getElementById('teamDropdown');
  const addMemberBtn = document.getElementById('addMemberBtn');

  teamToggle.addEventListener('click', ()=>{
    const open = teamDropdown.style.display === 'block';
    teamDropdown.style.display = open ? 'none':'block';
    teamDropdown.setAttribute('aria-hidden', open ? 'true' : 'false');
  });

  // Open slack links when clicking a member
  teamDropdown.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-slack]');
    if(!a) return;
    e.preventDefault();
    const url = a.dataset.slack;
    window.open(url, '_blank');
  });

  // For the prompt toggle
  document.body.addEventListener('click', (e)=>{
    const placeholder = e.target.closest('.prompt-placeholder');
    if(!placeholder) return;

    const targetSelector = placeholder.dataset.target;
    const content = document.querySelector(targetSelector);
    if(content){
      content.style.display = content.style.display === 'none' ? 'block' : 'none';
    }
  });

  // Add list item helper (used by prompts and items)
  function addListItem(listId, title, url){
    const ul = document.getElementById(listId);
    const li = document.createElement('li');
    if(listId === 'promptsList' && !url){
      // store prompt text directly
      const code = document.createElement('code'); 
      code.id = 'prompt-'+Date.now(); 
      code.textContent = title;
      const row = document.createElement('div'); 
      row.className='prompt-row';
      const controls = document.createElement('div');
      const copyBtn = document.createElement('button'); 
      copyBtn.className='copy-btn'; 
      copyBtn.textContent='Copy'; 
      copyBtn.dataset.copyselector = '#'+code.id;
      controls.appendChild(copyBtn);
      row.appendChild(code); 
      row.appendChild(controls);
      li.appendChild(row);
    } else {
      const a = document.createElement('a');
      a.target = '_blank'; 
      a.rel = 'noopener';
      a.href = url || '#';
      a.textContent = title + (url? '':' (no URL)');
      li.appendChild(a);
    }
    ul.appendChild(li);
  }
//******************js for button starts ***************************/
document.addEventListener("DOMContentLoaded", () => {
  const videos = quick.db.collection("videos");

  // Load all videos
  async function loadVideos() {
    const list = document.getElementById("videoList");
    const addBtn = document.getElementById("addVideoBtn");
    const deleteBtn = document.getElementById("deleteVideoBtn");

    // Remove only existing list items (keep the control buttons)
    list.querySelectorAll("li").forEach(li => li.remove());

    const all = await videos.find();
    console.log("Loading videos:", all);
    all.forEach(video => {
      const li = document.createElement("li");
      const row = document.createElement("div");
      row.className = "video-row";
      
      const a = document.createElement("a");
      a.href = video.url;
      a.textContent = video.name;
      a.target = "_blank";
      
      const actions = document.createElement("div");
      actions.className = "video-actions";
      
      const editBtn = document.createElement("button");
      editBtn.textContent = "Edit";
      editBtn.onclick = () => editVideo(video);
      
      const delBtn = document.createElement("button");
      delBtn.textContent = "Delete";
      delBtn.className = "delete-btn";
      delBtn.onclick = () => deleteVideoById(video.id);
      
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      
      row.appendChild(a);
      row.appendChild(actions);
      li.appendChild(row);

      // Add items to the list
      list.appendChild(li);
    });
  }

  // Add video
  async function addVideo() {
    const name = prompt("Enter video name:");
    const url = prompt("Enter video link:");
    if (!name || !url) return;

    try {
      await videos.create({ name, url, created_at: new Date().toISOString() });
      console.log("✅ Video saved:", name, url);
      // loadVideos() will be called automatically by the subscription
    } catch (err) {
      console.error("❌ Error saving video:", err);
    }
  }

  // Delete video by ID
  async function deleteVideoById(videoId) {
    if (confirm("Are you sure you want to delete this video?")) {
      try {
        await videos.delete(videoId);
        // loadVideos() will be called automatically by the subscription
      } catch (err) {
        console.error("❌ Error deleting video:", err);
        alert("❌ Error deleting video");
      }
    }
  }

  // Edit video
  async function editVideo(video) {
    const newName = prompt("Enter new video name:", video.name);
    if (newName === null) return;
    
    const newUrl = prompt("Enter new video URL:", video.url);
    if (newUrl === null) return;

    try {
      await videos.update(video.id, { name: newName, url: newUrl });
      // loadVideos() will be called automatically by the subscription
    } catch (err) {
      console.error("❌ Error updating video:", err);
      alert("❌ Error updating video");
    }
  }

  // Show video selection modal for bulk delete
  async function showVideoSelectionModal() {
    const allVideos = await videos.find();
    if (allVideos.length === 0) {
      alert("No videos to delete");
      return;
    }

    const modal = document.createElement("div");
    modal.className = "selection-modal";
    modal.innerHTML = `
      <div class="selection-content">
        <h3>Select Videos to Delete</h3>
        <div id="videoSelectionList"></div>
        <div class="selection-buttons">
          <button id="cancelVideoSelection">Cancel</button>
          <button id="deleteSelectedVideos">Delete Selected</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const videoList = modal.querySelector("#videoSelectionList");
    const selectedVideos = new Set();

    allVideos.forEach(video => {
      const item = document.createElement("div");
      item.className = "selection-item";
      item.innerHTML = `
        <span>${video.name}</span>
        <span>${video.url}</span>
      `;
      
      item.onclick = () => {
        if (selectedVideos.has(video.id)) {
          selectedVideos.delete(video.id);
          item.classList.remove("selected");
        } else {
          selectedVideos.add(video.id);
          item.classList.add("selected");
        }
      };
      
      videoList.appendChild(item);
    });

    modal.querySelector("#cancelVideoSelection").onclick = () => {
      document.body.removeChild(modal);
    };

    modal.querySelector("#deleteSelectedVideos").onclick = async () => {
      if (selectedVideos.size === 0) {
        alert("Please select at least one video to delete");
        return;
      }

      if (confirm(`Are you sure you want to delete ${selectedVideos.size} video(s)?`)) {
        try {
          for (const videoId of selectedVideos) {
            await videos.delete(videoId);
          }
          // loadVideos() will be called automatically by the subscription
          document.body.removeChild(modal);
        } catch (err) {
          console.error("❌ Error deleting videos:", err);
          alert("❌ Error deleting videos");
        }
      }
    };
  }

  // Button events
  document.getElementById("addVideoBtn").addEventListener("click", addVideo);
  document.getElementById("deleteVideoBtn").addEventListener("click", showVideoSelectionModal);

  // Realtime updates
  videos.subscribe({
    onCreate: loadVideos,
    onUpdate: loadVideos,
    onDelete: loadVideos
  });

  loadVideos();
});
//******************js for button ends ***************************/

  //**********************************item button js start *****************/ */
  document.addEventListener("DOMContentLoaded", () => {
    const items = quick.db.collection("items"); // Quick DB collection

    // Load all items
    async function loadItems() {
      const list = document.getElementById("itemList");
      const addBtn = document.getElementById("addItemBtn");
      const deleteBtn = document.getElementById("deleteItemBtn");

      // Remove only existing list items (keep the control buttons)
      list.querySelectorAll("li").forEach(li => li.remove());

      const all = await items.find();
      console.log("Loading items:", all);
      all.forEach(item => {
        const li = document.createElement("li");
        const row = document.createElement("div");
        row.className = "item-row";
        
        const a = document.createElement("a");
        a.href = item.url || "#";
        a.textContent = item.name;
        a.target = "_blank";
        
        const actions = document.createElement("div");
        actions.className = "item-actions";
        
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.onclick = () => editItem(item);
        
        const delBtn = document.createElement("button");
        delBtn.textContent = "Delete";
        delBtn.className = "delete-btn";
        delBtn.onclick = () => deleteItemById(item.id);
        
        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        row.appendChild(a);
        row.appendChild(actions);
        li.appendChild(row);

        // Add items to the list
        list.appendChild(li);
      });
    }

    // Add item
    async function addItem() {
      const name = prompt("Enter item name:");
      const url = prompt("Enter item link (optional):");
      if (!name) return;

      try {
        console.log("Adding item:", { name, url });
        await items.create({ name, url: url || "", created_at: new Date().toISOString() });
        console.log("Item added successfully");
        // loadItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error adding item:", err);
      }
    }

    // Delete item by ID
    async function deleteItemById(itemId) {
      if (confirm("Are you sure you want to delete this item?")) {
      try {
        await items.delete(itemId);
        // loadItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error deleting item:", err);
        alert("❌ Error deleting item");
      }
      }
    }

    // Edit item
    async function editItem(item) {
      const newName = prompt("Enter new item name:", item.name);
      if (newName === null) return;
      
      const newUrl = prompt("Enter new item URL:", item.url || "");
      if (newUrl === null) return;

      try {
        await items.update(item.id, { name: newName, url: newUrl || "" });
        // loadItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error updating item:", err);
        alert("❌ Error updating item");
      }
    }

    // Show item selection modal for bulk delete
    async function showItemSelectionModal() {
      const allItems = await items.find();
      if (allItems.length === 0) {
        alert("No items to delete");
        return;
      }

      const modal = document.createElement("div");
      modal.className = "selection-modal";
      modal.innerHTML = `
        <div class="selection-content">
          <h3>Select Items to Delete</h3>
          <div id="itemSelectionList"></div>
          <div class="selection-buttons">
            <button id="cancelItemSelection">Cancel</button>
            <button id="deleteSelectedItems">Delete Selected</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const itemList = modal.querySelector("#itemSelectionList");
      const selectedItems = new Set();

      allItems.forEach(item => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "selection-item";
        itemDiv.innerHTML = `
          <span>${item.name}</span>
          <span>${item.url || "No URL"}</span>
        `;
        
        itemDiv.onclick = () => {
          if (selectedItems.has(item.id)) {
            selectedItems.delete(item.id);
            itemDiv.classList.remove("selected");
          } else {
            selectedItems.add(item.id);
            itemDiv.classList.add("selected");
          }
        };
        
        itemList.appendChild(itemDiv);
      });

      modal.querySelector("#cancelItemSelection").onclick = () => {
        document.body.removeChild(modal);
      };

      modal.querySelector("#deleteSelectedItems").onclick = async () => {
        if (selectedItems.size === 0) {
          alert("Please select at least one item to delete");
          return;
        }

        if (confirm(`Are you sure you want to delete ${selectedItems.size} item(s)?`)) {
          try {
            for (const itemId of selectedItems) {
              await items.delete(itemId);
            }
            // loadItems() will be called automatically by the subscription
            document.body.removeChild(modal);
          } catch (err) {
            console.error("Error deleting items:", err);
            alert("❌ Error deleting items");
          }
        }
      };
    }

    // Attach events to the existing buttons
    document.getElementById("addItemBtn").addEventListener("click", addItem);
    document.getElementById("deleteItemBtn").addEventListener("click", showItemSelectionModal);

    // Realtime updates
    items.subscribe({
      onCreate: loadItems,
      onUpdate: loadItems,
      onDelete: loadItems
    });

    loadItems();
  });

  //**********************************item button js ends *****************/ */

  //**********************************other important stuff button js start *****************/ */
  document.addEventListener("DOMContentLoaded", () => {
    const otherItems = quick.db.collection("otherItems"); // Quick DB collection

    // Load all other items
    async function loadOtherItems() {
      const list = document.getElementById("otherItemsList");
      const addBtn = document.getElementById("addOtherItemBtn");
      const deleteBtn = document.getElementById("deleteOtherItemBtn");

      // Remove only existing list items (keep the control buttons)
      list.querySelectorAll("li").forEach(li => li.remove());

      const all = await otherItems.find();
      console.log("Loading other items:", all);
      all.forEach(item => {
        const li = document.createElement("li");
        const row = document.createElement("div");
        row.className = "item-row";
        
        const a = document.createElement("a");
        a.href = item.url || "#";
        a.textContent = item.name;
        a.target = "_blank";
        
        const actions = document.createElement("div");
        actions.className = "item-actions";
        
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.onclick = () => editOtherItem(item);
        
        const delBtn = document.createElement("button");
        delBtn.textContent = "Delete";
        delBtn.className = "delete-btn";
        delBtn.onclick = () => deleteOtherItemById(item.id);
        
        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        row.appendChild(a);
        row.appendChild(actions);
        li.appendChild(row);

        // Add items to the list
        list.appendChild(li);
      });
    }

    // Add other item
    async function addOtherItem() {
      const name = prompt("Enter item name:");
      const url = prompt("Enter item link (optional):");
      if (!name) return;

      try {
        console.log("Adding other item:", { name, url });
        await otherItems.create({ name, url: url || "", created_at: new Date().toISOString() });
        console.log("Other item added successfully");
        // loadOtherItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error adding other item:", err);
      }
    }

    // Delete other item by ID
    async function deleteOtherItemById(itemId) {
      if (confirm("Are you sure you want to delete this item?")) {
      try {
        await otherItems.delete(itemId);
        // loadOtherItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error deleting other item:", err);
        alert("❌ Error deleting other item");
      }
      }
    }

    // Edit other item
    async function editOtherItem(item) {
      const newName = prompt("Enter new item name:", item.name);
      if (newName === null) return;
      
      const newUrl = prompt("Enter new item URL:", item.url || "");
      if (newUrl === null) return;

      try {
        await otherItems.update(item.id, { name: newName, url: newUrl || "" });
        // loadOtherItems() will be called automatically by the subscription
      } catch (err) {
        console.error("Error updating other item:", err);
        alert("❌ Error updating other item");
      }
    }

    // Show other item selection modal for bulk delete
    async function showOtherItemSelectionModal() {
      const allItems = await otherItems.find();
      if (allItems.length === 0) {
        alert("No items to delete");
        return;
      }

      const modal = document.createElement("div");
      modal.className = "selection-modal";
      modal.innerHTML = `
        <div class="selection-content">
          <h3>Select Items to Delete</h3>
          <div id="otherItemSelectionList"></div>
          <div class="selection-buttons">
            <button id="cancelOtherItemSelection">Cancel</button>
            <button id="deleteSelectedOtherItems">Delete Selected</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const itemList = modal.querySelector("#otherItemSelectionList");
      const selectedItems = new Set();

      allItems.forEach(item => {
        const itemDiv = document.createElement("div");
        itemDiv.className = "selection-item";
        itemDiv.innerHTML = `
          <span>${item.name}</span>
          <span>${item.url || "No URL"}</span>
        `;
        
        itemDiv.onclick = () => {
          if (selectedItems.has(item.id)) {
            selectedItems.delete(item.id);
            itemDiv.classList.remove("selected");
          } else {
            selectedItems.add(item.id);
            itemDiv.classList.add("selected");
          }
        };
        
        itemList.appendChild(itemDiv);
      });

      modal.querySelector("#cancelOtherItemSelection").onclick = () => {
        document.body.removeChild(modal);
      };

      modal.querySelector("#deleteSelectedOtherItems").onclick = async () => {
        if (selectedItems.size === 0) {
          alert("Please select at least one item to delete");
          return;
        }

        if (confirm(`Are you sure you want to delete ${selectedItems.size} item(s)?`)) {
          try {
            for (const itemId of selectedItems) {
              await otherItems.delete(itemId);
            }
            // loadOtherItems() will be called automatically by the subscription
            document.body.removeChild(modal);
          } catch (err) {
            console.error("Error deleting other items:", err);
            alert("❌ Error deleting other items");
          }
        }
      };
    }

    // Attach events to the existing buttons
    document.getElementById("addOtherItemBtn").addEventListener("click", addOtherItem);
    document.getElementById("deleteOtherItemBtn").addEventListener("click", showOtherItemSelectionModal);

    // Realtime updates
    otherItems.subscribe({
      onCreate: loadOtherItems,
      onUpdate: loadOtherItems,
      onDelete: loadOtherItems
    });

    loadOtherItems();
  });

  //**********************************other important stuff button js ends *****************/ */

  //**********************************prompt button js start *****************/ */
  document.addEventListener("DOMContentLoaded", () => {
    const prompts = quick.db.collection("prompts"); // Quick DB collection

    // Load all prompts
    async function loadPrompts() {
      const list = document.getElementById("promptsList");
      const addBtn = document.getElementById("addPromptBtn");
      const deleteBtn = document.getElementById("deletePromptBtn");

      // Remove only existing list items (keep the control buttons)
      list.querySelectorAll("li").forEach(li => li.remove());

      const all = await prompts.find();
      console.log("Loading prompts:", all);
      all.forEach((promptData, index) => {
        const li = document.createElement("li");
        const placeholder = document.createElement("div");
        placeholder.className = "prompt-placeholder";
        placeholder.setAttribute("data-target", `#prompt${promptData.id}Content`);
        placeholder.textContent = (promptData.name || `Prompt ${index + 1}`) + " ▾";
        
        const content = document.createElement("div");
        content.className = "prompt-content";
        content.id = `prompt${promptData.id}Content`;
        content.style.display = "none";
        
        const code = document.createElement("code");
        code.id = `prompt-${promptData.id}`;
        code.textContent = promptData.content;
        
        const controls = document.createElement("div");
        const copyBtn = document.createElement("button");
        copyBtn.className = "copy-btn";
        copyBtn.textContent = "Copy";
        copyBtn.setAttribute("data-copyselector", `#prompt-${promptData.id}`);
        copyBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          // Manually handle the copy functionality
          const targetElement = document.querySelector(`#prompt-${promptData.id}`);
          if (targetElement) {
            navigator.clipboard.writeText(targetElement.textContent).then(() => {
              copyBtn.textContent = 'Copied!';
              setTimeout(() => copyBtn.textContent = 'Copy', 1200);
            }).catch(() => alert('Could not copy — please select and copy manually'));
          }
        };
        
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          deletePromptById(promptData.id);
        };
        
        controls.appendChild(copyBtn);
        controls.appendChild(deleteBtn);
        
        content.appendChild(code);
        content.appendChild(controls);
        
        li.appendChild(placeholder);
        li.appendChild(content);
        list.appendChild(li);
      });
    }

    // Add prompt
    async function addPrompt() {
      const name = prompt("Enter prompt name:");
      if (!name) return;
      
      const content = prompt("Enter prompt content:");
      if (!content) return;

      try {
        console.log("Adding prompt:", { name, content });
        const newPrompt = await prompts.create({ name, content, created_at: new Date().toISOString() });
        console.log("Prompt added successfully:", newPrompt);
        // loadPrompts() will be called automatically by the subscription
      } catch (err) {
        console.error("Error adding prompt:", err);
        alert("❌ Error adding prompt: " + err.message);
      }
    }

    // Delete prompt by ID
    async function deletePromptById(promptId) {
      console.log("Deleting prompt with ID:", promptId);
      if (confirm("Are you sure you want to delete this prompt?")) {
        try {
          await prompts.delete(promptId);
          console.log("Prompt deleted successfully");
          // loadPrompts() will be called automatically by the subscription
        } catch (err) {
          console.error("Error deleting prompt:", err);
          alert("❌ Error deleting prompt");
        }
      }
    }


    // Show prompt selection modal for bulk delete
    async function showPromptSelectionModal() {
      const allPrompts = await prompts.find();
      if (allPrompts.length === 0) {
        alert("No prompts to delete");
        return;
      }

      const modal = document.createElement("div");
      modal.className = "selection-modal";
      modal.innerHTML = `
        <div class="selection-content">
          <h3>Select Prompts to Delete</h3>
          <div id="promptSelectionList"></div>
          <div class="selection-buttons">
            <button id="cancelPromptSelection">Cancel</button>
            <button id="deleteSelectedPrompts">Delete Selected</button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const promptList = modal.querySelector("#promptSelectionList");
      const selectedPrompts = new Set();

      allPrompts.forEach(prompt => {
        const promptDiv = document.createElement("div");
        promptDiv.className = "selection-item";
        promptDiv.innerHTML = `
          <span>${prompt.name || "Unnamed Prompt"}</span>
          <span>${prompt.content.substring(0, 50)}${prompt.content.length > 50 ? '...' : ''}</span>
        `;
        
        promptDiv.onclick = () => {
          if (selectedPrompts.has(prompt.id)) {
            selectedPrompts.delete(prompt.id);
            promptDiv.classList.remove("selected");
          } else {
            selectedPrompts.add(prompt.id);
            promptDiv.classList.add("selected");
          }
        };
        
        promptList.appendChild(promptDiv);
      });

      modal.querySelector("#cancelPromptSelection").onclick = () => {
        document.body.removeChild(modal);
      };

      modal.querySelector("#deleteSelectedPrompts").onclick = async () => {
        if (selectedPrompts.size === 0) {
          alert("Please select at least one prompt to delete");
          return;
        }

        if (confirm(`Are you sure you want to delete ${selectedPrompts.size} prompt(s)?`)) {
          try {
            for (const promptId of selectedPrompts) {
              await prompts.delete(promptId);
            }
            // loadPrompts() will be called automatically by the subscription
            document.body.removeChild(modal);
          } catch (err) {
            console.error("Error deleting prompts:", err);
            alert("❌ Error deleting prompts");
          }
        }
      };
    }

    // Attach events to the buttons
    document.getElementById("addPromptBtn").addEventListener("click", addPrompt);
    document.getElementById("deletePromptBtn").addEventListener("click", showPromptSelectionModal);

    // Realtime updates
    prompts.subscribe({
      onCreate: loadPrompts,
      onUpdate: loadPrompts,
      onDelete: loadPrompts
    });

    loadPrompts();
  });

  //**********************************prompt button js ends *****************/ */

  // copy handler (event delegation)
  document.body.addEventListener('click', (e)=>{
    const cb = e.target.closest('.copy-btn');
    if(!cb) return;
    const sel = cb.dataset.copyselector;
    const el = document.querySelector(sel);
    if(!el) return;
    navigator.clipboard.writeText(el.textContent).then(()=>{
      cb.textContent = 'Copied!';
      setTimeout(()=>cb.textContent='Copy',1200);
    }).catch(()=>alert('Could not copy — please select and copy manually'));
  });

  // persist sample + user changes to localStorage
  function gatherState(){
    const state = {};
    ['itemList','docsList','miguelVideosList','promptsList','keannaVideosList','otherItemsList'].forEach(id=>{
      const ul = document.getElementById(id);
      state[id] = Array.from(ul.children).map(li=>{
        const a = li.querySelector('a');
        if(a) return {title:a.textContent, href:a.href};
        const code = li.querySelector('code');
        if(code) return {prompt: code.textContent};
        return {raw: li.textContent};
      });
    });
    // team members
    state.team = Array.from(teamDropdown.querySelectorAll('a[data-slack]')).map(a=>({name:a.textContent, slack:a.dataset.slack}));
    return state;
  }

  function restoreState(state){
    if(!state) return;
    ['itemList','docsList','miguelVideosList','promptsList','keannaVideosList','otherItemsList'].forEach(id=>{
      const ul = document.getElementById(id); ul.innerHTML='';
      const items = state[id] || [];
      items.forEach(it=>{
        const li = document.createElement('li');
        if(it.href){ 
          const a = document.createElement('a'); 
          a.href=it.href; 
          a.target='_blank'; 
          a.rel='noopener'; 
          a.textContent=it.title; 
          li.appendChild(a); 
        }
        else if(it.prompt){ 
          const code = document.createElement('code'); 
          code.textContent = it.prompt; 
          const row = document.createElement('div'); 
          row.className='prompt-row'; 
          const controls = document.createElement('div'); 
          const copyBtn = document.createElement('button'); 
          copyBtn.className='copy-btn'; 
          copyBtn.textContent='Copy'; 
          copyBtn.dataset.copyselector = '#'+(code.id = 'prompt-'+Date.now()); 
          controls.appendChild(copyBtn); 
          row.appendChild(code); 
          row.appendChild(controls); 
          li.appendChild(row); 
        }
        else li.textContent = it.raw || JSON.stringify(it);
        ul.appendChild(li);
      });
    });
    // restore team members
    const anchors = teamDropdown.querySelectorAll('a[data-slack]');
    anchors.forEach(a=>a.remove());
    (state.team||[]).forEach(m=>{
      const a = document.createElement('a'); 
      a.href='#'; 
      a.dataset.slack = m.slack || '#'; 
      a.textContent = m.name || 'Unnamed';
      teamDropdown.insertBefore(a, addMemberBtn);
    });
  }

  function saveState(){
    localStorage.setItem('teamMiguelHub', JSON.stringify(gatherState()));
  }

  // on load, attempt to restore
  try{
    const raw = localStorage.getItem('teamMiguelHub');
    if(raw) restoreState(JSON.parse(raw));
  }catch(e){console.warn('Could not restore state',e)}

})();
