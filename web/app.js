    (function () {
      'use strict';
      const FLAVORS = [
        { id: 'ajo', name: 'Ajo', desc: 'Cremoso clásico', color: '#D4A359', prepOrder: 1 },
        { id: 'queso', name: 'Queso de bola', desc: 'Con queso rallado encima', color: '#C97A2B', prepOrder: 2 },
        { id: 'xcatik', name: 'Chile Xcatik', desc: 'Tatemado yucateco (no habanero)', color: '#EAB308', prepOrder: 3 },
        { id: 'chipotle', name: 'Chipotle', desc: 'Ahumado suave', color: '#B9382C', prepOrder: 4 },
      ];
      const DISPLAY_FLAVORS = [FLAVORS[0], FLAVORS[2], FLAVORS[3], FLAVORS[1]];
      const SIZES = [
        { id: 's250', label: '250 g', cup: '1/4 L', liters: 0.25, price: 50, eq250: 1 },
        { id: 's500', label: '1/2 kg', cup: '1/2 L', liters: 0.50, price: 100, eq250: 2 },
        { id: 's1000', label: '1 kg', cup: '1 L', liters: 1.00, price: 200, eq250: 4 },
      ];
      const STATUSES = [
        { id: 'pendiente', label: 'Pendiente', next: 'en_preparacion', nextLabel: 'Preparar' },
        { id: 'en_preparacion', label: 'En preparación', next: 'en_ruta', nextLabel: 'A ruta' },
        { id: 'en_ruta', label: 'En ruta', next: 'entregado', nextLabel: 'Entregado' },
        { id: 'entregado', label: 'Entregado', next: 'pagado', nextLabel: 'Pagado' },
        { id: 'pagado', label: 'Pagado', next: 'pendiente', nextLabel: 'Reiniciar' },
      ];
      const INVENTORY_ITEMS = [
        { id: 'cup250', name: 'Vasos Jaguar 1/4 L (250 ml)', unit: 'pzas' },
        { id: 'cup500', name: 'Vasos Jaguar 1/2 L (500 ml)', unit: 'pzas' },
        { id: 'cup1000', name: 'Vasos Jaguar 1 L (1000 ml)', unit: 'pzas' },
        { id: 'lids', name: 'Tapas compartidas Jaguar', unit: 'pzas' },
        { id: 'lbl_ajo', name: 'Etiquetas 6 cm — Ajo', unit: 'pzas' },
        { id: 'lbl_xcatik', name: 'Etiquetas 6 cm — Chile Xcatik', unit: 'pzas' },
        { id: 'lbl_chipotle', name: 'Etiquetas 6 cm — Chipotle', unit: 'pzas' },
        { id: 'lbl_queso', name: 'Etiquetas 6 cm — Queso de bola', unit: 'pzas' },
        { id: 'bread', name: 'Pan tostado (porciones)', unit: 'porc.' },
        { id: 'phila', name: 'Queso crema Philadelphia (barras 190 g)', unit: 'barras' },
        { id: 'lala', name: 'Crema entera Lala', unit: 'L' },
      ];
      const STORAGE_KEY = 'dips_dona_conchy_pro_v4';
      const SNAPSHOTS_KEY = 'dips_dona_conchy_snapshots_v4';
      function emptyMatrix() {
        const m = {};
        DISPLAY_FLAVORS.forEach(f => { m[f.id] = { s250: 0, s500: 0, s1000: 0 }; });
        return m;
      }
      function formatDateISO(d) {
        const pad = n => String(n).padStart(2, '0');
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      }
      function addDaysISO(baseISO, delta) {
        const p = baseISO.split('-').map(Number);
        const d = new Date(p[0], p[1] - 1, p[2]);
        d.setDate(d.getDate() + delta);
        return formatDateISO(d);
      }
      function todayISO() { return formatDateISO(new Date()); }
      function defaultCosts() {
        return {
          cup250: 3.5, cup500: 4.5, cup1000: 6.0, lid: 1.5, label: 1.0, bread: 3.0,
          flavorPerLiter: { ajo: 85, xcatik: 95, chipotle: 92, queso: 115 },
        };
      }
      function defaultInventory() {
        return {
          philaPerLiter: 2.5, lalaPerLiter: 0.45,
          items: {
            cup250: { stock: 45, min: 20 }, cup500: { stock: 18, min: 10 }, cup1000: { stock: 12, min: 8 },
            lids: { stock: 75, min: 30 }, lbl_ajo: { stock: 30, min: 15 }, lbl_xcatik: { stock: 12, min: 15 },
            lbl_chipotle: { stock: 24, min: 15 }, lbl_queso: { stock: 22, min: 15 },
            bread: { stock: 40, min: 20 }, phila: { stock: 14, min: 8 }, lala: { stock: 4.5, min: 2 },
          },
        };
      }
      function defaultWaTemplates() {
        return {
          bienvenida: '¡Hola {nombre}! 😃 Bienvenido a Dips de Doña Conchy (Chenkú, Mérida). Hacemos dips artesanales de Ajo, Xcatik, Chipotle y Queso de bola con pan tostado incluido. ¿Qué sabores te gustaría probar hoy? Para servirle 🙌',
          confirm: '¡Qué tal {nombre}, buenas tardes! 😃 Su pedido quedó apartado: {sabores} — Total {total}. Se lo llevamos el {fecha} ({hora}). Para servirle 🙌',
          en_camino: '¡Ya voy en camino con su pedido, {nombre}! 🛵😃 Llego en unos minutos. Para servirle.',
          gracias: '¡Muchas gracias por su compra, {nombre}! 🙌😃 Esperamos que disfruten mucho sus dips. Para servirle.',
          encuesta: '¡Hola {nombre}! 😃 Gracias por pedir en Dips de Doña Conchy. ¿Nos ayudas con 3 preguntas? 1) ¿Sabor favorito? 2) Calificación 1-5 ⭐ 3) ¿Volverías a pedir? Para servirle.',
          reactivacion: '¡Hola {nombre}! 😃 Te saludamos de Dips de Doña Conchy. Esta semana tenemos dips recién hechos ({sabores}) con envío gratis en Mérida desde 3 piezas 🥣 Para servirle.',
          cierre_cupo: '¡Aviso importante! ⏳ Hoy cerramos cupo de pedidos a las {hora} para entregar el {fecha}. Aparta tus dips antes de que se acaben 😃 Para servirle.',
          temporada: '¡Hola {nombre}! 🎉 Ya abrimos encargos de temporada ({fecha}). Aparta tu kilo combinado surtido ($200) antes del cierre de cupo 😃 Para servirle.',
          referido: '¡Hola {nombre}! 🎁 Comparte tu código de referido con un amigo: ambos ganan beneficio en su pedido de Dips de Doña Conchy 😃 Para servirle.',
        };
      }
      function defaultRecipes() {
        return JSON.parse(JSON.stringify(window.shopSettings.recipes || {ajo:[],xcatik:[],chipotle:[],queso:[]}));
      }
      function defaultIngredientStock() {
        return JSON.parse(JSON.stringify(window.shopSettings.ingredients || {}));
      }
      function syncCostsFromRecipes() {
        if (!state || !state.recipes) return;
        DISPLAY_FLAVORS.forEach(f => {
          const list = state.recipes[f.id] || [];
          if (list.length > 0) {
            const sum = list.reduce((acc, ing) => acc + (Number(ing.qtyPerL) || 0) * ((Number(ing.packCost) || 0) / Math.max(1, Number(ing.packSize) || 1)), 0);
            state.costs.flavorPerLiter[f.id] = Number(sum.toFixed(2));
          }
        });
      }
      function freshState() {
        const today = todayISO();
        const inventory = defaultInventory();
        Object.values(inventory.items).forEach(i=> i.stock=0);
        return {
          theme: 'auto', activeView: 'hoy', activeDate: today,
          hoySubMode: 'orders', breadMode: 'per250', statsRange: 'week', routeMode: 'smart',
          calSubMode: 'month', costSubMode: 'unit', histSubMode: 'stats', invSubMode: 'stock', cliSubMode: 'dir',
          highContrast: false,
          lang: 'es',
          fontScale: 'normal',
          crmSegment: 'all',
          pendingChangesCount: 0,
          reactivationResponses: {},
          tourDone: true,
          activeRole: 'dueno',
          branches: { p1: 'Chenkú (Principal)', p2: 'Punto 2 (Norte / Feria)' },
          branchStock: {
            p1: { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 },
            p2: { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 },
          },
          branchTransfers: [],
          waTemplates: defaultWaTemplates(),
          errorLog: [],
          rolePins: { dueno: '', produccion: '', repartidor: '' },
          activeRecipeFlavor: 'ajo',
          privatePickupAddress: '',
          flavorAvailability: { ajo: true, xcatik: true, chipotle: true, queso: true },
          recipes: defaultRecipes(),
          ingredientStock: defaultIngredientStock(),
          gasConfig: { pricePerLiter: 24.5, kmPerLiter: 32 },
          shippingRules: { meridaFreeMin: 3, meridaFee: 35, outerFreeMin: 4, outerFee: 55, pickupFee: 0 },
          loyaltyConfig: { stampsGoal: 6, rewardText: '1 dip de 250 g gratis', referrerBenefit: '$25 desc. en siguiente pedido', referredBenefit: '$25 desc. en primer pedido' },
          loyaltyRewardsClaimed: {},
          referrals: [],
          calYear: Number(today.slice(0, 4)), calMonth: Number(today.slice(5, 7)) - 1,
          heavyThreshold: 15, monthlyGoal: 10000, fixedExpenses: 0,
          filterInactiveClients: false, showPickupInRoute: false, deliveryFieldsOpen: false, importerOpen: false, lastPaymentMethod: 'Efectivo',
          closedDays: {},
          costs: defaultCosts(),
          inventory, pin:'', lastExportAt:0, backupReminderDays:3, createdAt:Date.now(),
          season:{name:'Nueva temporada',deadline:today,deliveryDate:addDaysISO(today,1),maxPieces:60,orders:[]},
          clientNotes:{},routeLogs:{},journal:{},days:{},seasonalPrices:[],b2bClients:[],reconTxs:[],
          auditLog:[],lots:[],suppliers:[],payables:[],helperLogs:[],reminders:[],waste:[],priceHistory:[],
          surveys:[],promos:[],recurring:[],campaignsHistory:[],waitlist:[],
          cashFlow:{cashHand:0,bank:0,pendingTransfers:0,savingsGoal:{name:'Fondo de crecimiento',target:5000,saved:0,weeks:12}},
          personalBiz:{ownerSalary:0,reinvestPct:20,emergCurrent:0,emergGoal:10000,draws:[]},
          dailyFlavorCaps:{ajo:24,xcatik:24,chipotle:20,queso:24}
        };
      }

      function uid() {
        return 'dc-' + Date.now() + '-' + crypto.getRandomValues(new Uint32Array(1))[0];
      }

      function permitted() {
        if (state.activeRole === 'repartidor') return ['ruta'];
        if (state.activeRole === 'produccion') return ['hoy','inventario','calendario'];
        return Object.keys(VIEW_GROUPS);
      }

      let filterMode = 'all';
      let state = loadState();
      let undoStack = [];
      let orderForm = { combo: 0, matrix: emptyMatrix() };
      let seasonForm = { combo: 0, matrix: emptyMatrix() };
      let parsedDraft = null;
      let confirmCallback = null;
      let editingOrderRef = null;
      let motoIndex = 0;
      let pinBuffer = '';
      function decodeBackup(text) {
        const data=JSON.parse(text,(key,value)=>{
          if (['__proto__','prototype','constructor'].includes(key)) throw Error('Clave inválida');
          return value;
        });
        const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d) && addDaysISO(d,0)===d;
        const quantity=v=>Number.isInteger(Number(v)) && v>=0 && v<=99999;
        function validateMatrix(m){
          for(const f of DISPLAY_FLAVORS) for(const s of SIZES) {
            const entry=m[f.id];
            if(!quantity(entry[s.id])) throw Error('Cantidad inválida');
          }
        }
        function validateOrders(orders) {
          if (!Array.isArray(orders)) throw Error();
          for(const o of orders){
            if(!o || !/^[\w.-]+$/.test(o.id) || typeof o.client!=='string' || !quantity(o.combo || 0)
              || !STATUSES.some(s=>s.id===o.status)) throw Error('Pedido no válido');
            validateMatrix(o.matrix);
          }
        }
        if(!data || !data.days || Array.isArray(data.days) || typeof data.days!=='object' ||
            !data.costs || !data.costs.flavorPerLiter || !data.inventory || !data.season ||
            !validDate(data.activeDate) || !INVENTORY_ITEMS.every(i=>Number.isFinite(data.inventory.items[i.id].stock))) throw Error();
        for (const [date,day] of Object.entries(data.days)) {
          if(!validDate(date)) throw Error();
          validateOrders(day.orders);
          if(!day.quickMatrix) day.quickMatrix=emptyMatrix();
          validateMatrix(day.quickMatrix);
        }
        validateOrders(data.season.orders);
        const defaults=freshState();
        for(const [key,v] of Object.entries(defaults)){
          if(data[key] == null) continue;
          if(Array.isArray(v) && !Array.isArray(data[key])) throw Error();
          if(typeof v==='object' && typeof data[key]!=='object') throw Error();
        }
        return {...defaults,...data};
      }

      function loadState() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return freshState();
        try {
          const saved=JSON.parse(raw);
          return {...freshState(),...saved, activeDate:todayISO(),activeView:'hoy',importerOpen:false};
        } catch (err) {
          const msg=document.createElement('div');
          msg.textContent='No se pudo abrir la base de pedidos. Se conservó la copia local.';
          document.body.replaceChildren(msg);
          throw err;
        }
      }

      function saveDailySnapshot(manual=false) {
        try {
          const prev=JSON.parse(localStorage.getItem(SNAPSHOTS_KEY)||'[]');
          const date=todayISO();
          const entry={date,manual,savedAt:new Date().toLocaleTimeString('es-MX'),data:JSON.stringify(state)};
          const list=[entry,...prev.filter(s=>manual || s.manual || s.date!==date)].slice(0,7);
          while(list.length) {
            try {localStorage.setItem(SNAPSHOTS_KEY,JSON.stringify(list));return true;}
            catch(err){list.pop();}
          }
        } catch(err) {console.warn('No se pudo leer el historial de respaldos');}
        return false;
      }

      function saveState(skipQueueInc) {
        if (!skipQueueInc) state.pendingChangesCount=(Number(state.pendingChangesCount)||0)+1;
        const msg=document.getElementById('storageNotice');
        const record=JSON.stringify(state);
        let ok=false;
        try {localStorage.setItem(STORAGE_KEY,record);ok=true;}
        catch(err) {
          try {
            const copies=JSON.parse(localStorage.getItem(SNAPSHOTS_KEY)||'[]');
            while(copies.length && !ok){
              copies.pop();
              localStorage.setItem(SNAPSHOTS_KEY,JSON.stringify(copies));
              try{localStorage.setItem(STORAGE_KEY,record);ok=true;}catch(e){}
            }
          } catch(e){}
        }
        const hasSnapshot=ok && saveDailySnapshot();
        msg.classList.toggle('hidden',hasSnapshot);
        msg.textContent=hasSnapshot ? '' : ok ? 'No hay espacio para la copia automática. Exporta un respaldo JSON.' :
          'No se guardaron los últimos cambios. Exporta un respaldo JSON antes de cerrar.';
        updateOfflineIndicator();
        if(!ok){ document.getElementById('offlineStatusText').textContent='Sin guardar'; window.scrollTo(0,0); }
        return ok;
      }


      function pushUndo() {
        try {
          undoStack.push(JSON.stringify(state));
          if (undoStack.length > 25) undoStack.shift();
          document.getElementById('btnUndo').disabled = undoStack.length === 0;
        } catch (e) {}
      }
      function doUndo() {
        if (undoStack.length === 0) { toast('No hay cambios para deshacer.'); return; }
        try {
          state = JSON.parse(undoStack.pop());
          document.getElementById('btnUndo').disabled = undoStack.length === 0;
          saveState();
          switchView(state.activeView || 'hoy');
          toast('Último cambio deshecho');
        } catch (e) {}
      }
      function getDay(dateStr) {
        if (!state.days[dateStr]) state.days[dateStr] = { quickCombo: 0, quickMatrix: emptyMatrix(), checklist: {}, orders: [] };
        if (!state.days[dateStr].checklist) state.days[dateStr].checklist = {};
        return state.days[dateStr];
      }
      function esc(str) {
        return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }
      function money(val) { return '$' + Number(val || 0).toLocaleString('es-MX',{maximumFractionDigits:2}); }
      function moneyDec(val) { return '$' + Number(val || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
      function fmtLiters(val) {
        const n = Number(val || 0);
        return n.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1') + ' L';
      }
      let toastTimer = null;
      function toast(msg, withUndo) {
        const el = document.getElementById('toast');
        if (document.getElementById('offlineStatusText').textContent==='Sin guardar') msg='No se guardó. Exporta un respaldo JSON.';
        el.innerHTML = withUndo
          ? `<span>${esc(msg)}</span><button type="button" class="toast-undo-btn" id="btnToastUndo">Deshacer</button>`
          : `<span>${esc(msg)}</span>`;
        el.classList.remove('hidden');
        const uBtn = document.getElementById('btnToastUndo');
        if (uBtn) uBtn.addEventListener('click', () => { el.classList.add('hidden'); doUndo(); });
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), withUndo ? 5500 : 2600);
      }
      function askConfirm(title, message, onOk) {
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        confirmCallback = onOk;
        document.getElementById('confirmModal').classList.remove('hidden');
      }
      function copyText(text, successMsg) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => toast(successMsg)).catch(() => fallbackCopy(text, successMsg));
        } else fallbackCopy(text, successMsg);
      }
      function fallbackCopy(text, successMsg) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast(successMsg); } catch (e) { toast('No se pudo copiar.'); }
        document.body.removeChild(ta);
      }
      function applyTheme() {
        if (state.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        else if (state.theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
        else document.documentElement.removeAttribute('data-theme');
      }
      // ---- PROMOTIONS ENGINE ----
      function getActivePromosForDate(dateStr) {
        return (state.promos || []).filter(p => p.active && (!p.start || dateStr >= p.start) && (!p.end || dateStr <= p.end));
      }
      function unitCost(flavorId, sizeId) {
        const c = state.costs;
        const sizeObj = SIZES.find(s => s.id === sizeId);
        const cupCost = sizeId === 's250' ? c.cup250 : (sizeId === 's500' ? c.cup500 : c.cup1000);
        const ingCost = (c.flavorPerLiter[flavorId] || 0) * sizeObj.liters;
        const breadUnits = state.breadMode === 'perCup' ? 1 : sizeObj.eq250;
        return cupCost + c.lid + c.label + (c.bread * breadUnits) + ingCost;
      }
      function listPrice(size, date=state.activeDate){
        const rule=state.seasonalPrices.find(r=>r.active && (!r.start || date>=r.start) && (!r.end || date<=r.end));
        const standard={s250:50,s500:100,s1000:200,combo:200};
        return rule ? Number(rule[size==='combo'?'pCombo':'p'+size.slice(1)]) : standard[size];
      }
      function orderMetrics(ord) {
        const c = Math.max(0, parseInt(ord.combo, 10) || 0);
        const oDate = ord.date || state.activeDate;
        const [pr250,pr500,pr1000,prCombo]=['s250','s500','s1000','combo'].map(size=>listPrice(size,oDate));
        let baseRev = c * prCombo, eq250 = c * 4, cups = c * 4, liters = c * 1.0, cost = 0;
        DISPLAY_FLAVORS.forEach(f => {
          const m = (ord.matrix && ord.matrix[f.id]) || { s250: 0, s500: 0, s1000: 0 };
          const ind250 = parseInt(m.s250, 10) || 0, q500 = parseInt(m.s500, 10) || 0, q1000 = parseInt(m.s1000, 10) || 0;
          baseRev += ind250 * pr250 + q500 * pr500 + q1000 * pr1000;
          eq250 += ind250 + q500 * 2 + q1000 * 4;
          cups += ind250 + q500 + q1000;
          liters += ind250 * 0.25 + q500 * 0.5 + q1000 * 1.0;
          cost += (ind250 + c) * unitCost(f.id, 's250') + q500 * unitCost(f.id, 's500') + q1000 * unitCost(f.id, 's1000');
        });
        // Apply active promos for order date
        const activePromos = getActivePromosForDate(ord.date || state.activeDate);
        let discount = 0;
        const appliedNames = [];
        activePromos.forEach(pr => {
          if (pr.type === 'combo_price' && c > 0 && pr.value < prCombo) {
            discount += c * (prCombo - Number(pr.value));
            appliedNames.push(pr.name);
          } else if (pr.type === 'percent_off' && pr.value > 0 && baseRev > 0) {
            discount += Math.round(baseRev * (Number(pr.value) / 100));
            appliedNames.push(pr.name);
          }
        });
        const sr = state.shippingRules || { meridaFreeMin: 3, meridaFee: 35, outerFreeMin: 4, outerFee: 55, pickupFee: 0 };
        let shippingFee = 0;
        const hasFreeOuterPromo = activePromos.some(pr => pr.type === 'free_ship_outer');
        if (eq250 > 0 && ord.zone !== 'Recoge en Chenkú') {
          if (ord.zone === 'Fuera de periférico / Caucel') {
            if (eq250 < (sr.outerFreeMin || 4) && !hasFreeOuterPromo) shippingFee = Number(sr.outerFee) || 0;
          } else {
            if (eq250 < (sr.meridaFreeMin || 3)) shippingFee = Number(sr.meridaFee) || 0;
          }
        }
        discount = Math.min(baseRev, Math.max(0,discount));
        const saved=ord.quote;
        if(saved && saved.zone===ord.zone && saved.date===ord.date && saved.items===describeOrderItems(ord)){
          baseRev=saved.baseRev;shippingFee=saved.shippingFee;discount=saved.discount;
        }
        const rev = Math.round((baseRev - discount + shippingFee) * 100) / 100;
        const deposit = Math.min(rev, Math.max(0, Number(ord.deposit) || 0));
        const balance = ord.status === 'pagado' ? 0 : Math.max(0, rev - deposit);
        return { baseRev, discount, shippingFee, appliedNames, rev, deposit, balance, eq250, cups, liters, cost, profit: rev - cost };
      }
      function computeProductionFromOrders(ordersList) {
        const combined = emptyMatrix();
        let orderTotal = 0, cashPaid = 0, transferPaid = 0, unpaidCount = 0, unpaidAmount = 0, totalCost = 0, totalDiscount = 0;
        ordersList.forEach(ord => {
          const c = Math.max(0, parseInt(ord.combo, 10) || 0);
          const ms = orderMetrics(ord);
          orderTotal += ms.rev; totalCost += ms.cost;
          totalDiscount += ms.discount;
          if (ord.status === 'pagado') {
            if (ord.payment === 'Transferencia') transferPaid += ms.rev;
            else cashPaid += ms.rev;
          } else {
            if (ms.deposit > 0) {
              if (ord.payment === 'Transferencia') transferPaid += ms.deposit;
              else cashPaid += ms.deposit;
            }
            if (ms.balance > 0) unpaidCount += 1;
            unpaidAmount += ms.balance;
          }
          DISPLAY_FLAVORS.forEach(f => {
            const m = (ord.matrix && ord.matrix[f.id]) || { s250: 0, s500: 0, s1000: 0 };
            combined[f.id].s250 += c + (parseInt(m.s250, 10) || 0);
            combined[f.id].s500 += parseInt(m.s500, 10) || 0;
            combined[f.id].s1000 += parseInt(m.s1000, 10) || 0;
          });
        });
        return finalizeProduction(combined, totalCost, { orderTotal, cashPaid, transferPaid, unpaidCount, unpaidAmount, totalDiscount, orderCount: ordersList.length });
      }
      function computeProductionFromQuick(dayObj) {
        const combined = emptyMatrix();
        const c = Math.max(0, parseInt(dayObj.quickCombo, 10) || 0);
        let totalCost = 0;
        DISPLAY_FLAVORS.forEach(f => {
          const m = (dayObj.quickMatrix && dayObj.quickMatrix[f.id]) || { s250: 0, s500: 0, s1000: 0 };
          const q250 = c + (parseInt(m.s250, 10) || 0), q500 = parseInt(m.s500, 10) || 0, q1000 = parseInt(m.s1000, 10) || 0;
          combined[f.id].s250 = q250; combined[f.id].s500 = q500; combined[f.id].s1000 = q1000;
          totalCost += q250 * unitCost(f.id, 's250') + q500 * unitCost(f.id, 's500') + q1000 * unitCost(f.id, 's1000');
        });
        const quote=orderMetrics({combo:c,matrix:dayObj.quickMatrix,date:Object.keys(state.days).find(d=>state.days[d]===dayObj)||state.activeDate,zone:'Recoge en Chenkú'});
        return finalizeProduction(combined, totalCost, { orderTotal:quote.rev,cashPaid: 0, transferPaid: 0, unpaidCount: 0, unpaidAmount: 0, totalDiscount: 0, orderCount: 0 });
      }
      function finalizeProduction(combined, totalCost, meta) {
        const cups = { s250: 0, s500: 0, s1000: 0, total: 0 };
        const flavors = {};
        let totalLiters = 0, grossRevenue = 0, bread250 = 0;
        DISPLAY_FLAVORS.forEach(f => {
          const q250 = combined[f.id].s250, q500 = combined[f.id].s500, q1000 = combined[f.id].s1000;
          const liters = q250 * 0.25 + q500 * 0.5 + q1000 * 1.0;
          const labels = q250 + q500 + q1000;
          const rev = q250 * 50 + q500 * 100 + q1000 * 200;
          flavors[f.id] = { q250, q500, q1000, liters, labels, rev };
          cups.s250 += q250; cups.s500 += q500; cups.s1000 += q1000; cups.total += labels;
          totalLiters += liters; grossRevenue += rev;
          bread250 += q250 + q500 * 2 + q1000 * 4;
        });
        const totalRevenue = meta.orderTotal != null ? meta.orderTotal : Math.max(0, grossRevenue - (meta.totalDiscount || 0));
        const bread = state.breadMode === 'perCup' ? cups.total : bread250;
        return { cups, lids: cups.total, bread, totalLiters, totalRevenue, totalCost, netProfit: totalRevenue - totalCost, flavors, ...meta };
      }
      function computeDayCombined(dayObj) {
        return (dayObj.orders && dayObj.orders.length > 0) ? computeProductionFromOrders(dayObj.orders) : computeProductionFromQuick(dayObj);
      }
      function currentHoyProduction() {
        const d = getDay(state.activeDate);
        return state.hoySubMode === 'quick' ? computeProductionFromQuick(d) : computeProductionFromOrders(d.orders);
      }
            // Guardar lo realmente descontado, incluso si faltaba material al vender.
      function stockLevels(){
        const map={};
        for(const [k,v] of Object.entries(state.inventory.items)) map['i:'+k]=v.stock;
        for(const [k,v] of Object.entries(state.ingredientStock)) map['r:'+k]=v.stock;
        for(const l of state.lots) map['l:'+l.id]=l.remLiters;
        return map;
      }
      function lockPrice(order){
        delete order.quote;
        const {baseRev,shippingFee,discount}=orderMetrics(order);
        order.quote={date:order.date,zone:order.zone,items:describeOrderItems(order),baseRev,shippingFee,discount};
      }
      function takeStock(order){
        lockPrice(order);
        const before=stockLevels();
        adjustInventoryByProd(computeProductionFromOrders([order]),-1);
        order.deductions=Object.entries(stockLevels())
          .map(([k,v])=>[k, Number(((before[k]||0)-v).toFixed(3))]).filter(([,qty])=>qty>0);
      }
      function returnStock(order){
        if(!Array.isArray(order.deductions))return;
        for(const [key,qty] of order.deductions){
          const id=key.slice(2);
          if(!Number.isFinite(qty) || qty<=0) continue;
          if(key.startsWith('l:')){
            const lot=state.lots.find(l=>l.id===id);
            if(!lot) continue;
            lot.remLiters=Math.min(lot.initialLiters, Number((lot.remLiters+qty).toFixed(3)));
            if(lot.status==='agotado')lot.status='activo';
          }else{
            const obj=(key.startsWith('i:')?state.inventory.items:state.ingredientStock)[id];
            if(obj && Number.isFinite(obj.stock)) obj.stock=Number((obj.stock+qty).toFixed(3));
          }
        }
        order.deductions=[];
      }
      function releaseDay(date){
        const day=getDay(date);
        day.orders.forEach(returnStock);
        if(day.quickStock) returnStock(day.quickStock);
      }


      function adjustInventoryByProd(prod, dir) {
        const inv = state.inventory, it = inv.items;
        const apply = (k, amt) => { it[k].stock = Math.max(0, Number((it[k].stock + dir * amt).toFixed(2))); };
        apply('cup250', prod.cups.s250); apply('cup500', prod.cups.s500); apply('cup1000', prod.cups.s1000);
        apply('lids', prod.lids);
        DISPLAY_FLAVORS.forEach(f => apply('lbl_' + f.id, prod.flavors[f.id].labels));
        apply('bread', prod.bread);
        apply('phila', prod.totalLiters * (Number(inv.philaPerLiter) || 0));
        apply('lala', prod.totalLiters * (Number(inv.lalaPerLiter) || 0));
        // Deduct recipe ingredients in g / ml / pza
        if (state.recipes && state.ingredientStock) {
          DISPLAY_FLAVORS.forEach(f => {
            const lit = (prod.flavors && prod.flavors[f.id] && prod.flavors[f.id].liters) || 0;
            if (lit <= 0) return;
            (state.recipes[f.id] || []).forEach(ing => {
              if (!state.ingredientStock[ing.id]) {
                state.ingredientStock[ing.id] = { name: ing.name, unit: ing.unit, stock: 0, min: 100, provider: ing.provider || 'super', packCost: ing.packCost || 0, packSize: ing.packSize || 1 };
              }
              const sItem = state.ingredientStock[ing.id];
              sItem.stock = Math.max(0, Number((sItem.stock + dir * lit * (Number(ing.qtyPerL) || 0)).toFixed(1)));
            });
          });
        }
        // FIFO batch deduction when selling (dir < 0)
        if (dir < 0 && Array.isArray(state.lots)) {
          DISPLAY_FLAVORS.forEach(f => {
            let needL = (prod.flavors && prod.flavors[f.id] && prod.flavors[f.id].liters) || 0;
            if (needL <= 0) return;
            const activeLots = state.lots
              .filter(l => l.flavor === f.id && l.status === 'activo' && l.remLiters > 0 && (!l.expiry || l.expiry >= todayISO()))
              .sort((a, b) => a.date.localeCompare(b.date));
            for (const lot of activeLots) {
              if (needL <= 0) break;
              const take = Math.min(lot.remLiters, needL);
              lot.remLiters = Number((lot.remLiters - take).toFixed(2));
              needL = Number((needL - take).toFixed(2));
              if (lot.remLiters <= 0) lot.status = 'agotado';
            }
          });
        }
      }
      // ---- 1. WHATSAPP MESSAGE PARSER ----
      function parseWhatsAppOrderText(raw) {
        const text = (raw || '').trim();
        const lower = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const matrix = emptyMatrix();
        let combo = 0;
        const wordToNum = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 };
        const toInt = tok => (wordToNum[tok] != null ? wordToNum[tok] : (parseInt(tok, 10) || 1));
        const normalized=lower.replace(/½/g,' medio ').replace(/\b1\s*\/\s*2\s*(?:kg|kilo)?/g,' medio ')
          .replace(/\b250\s*(?:g|gr|gramos?)\b/g,' cuarto ').replace(/\b500\s*(?:g|gr|gramos?)\b/g,' medio ')
          .replace(/\b1000\s*(?:g|gr|gramos?)\b/g,' kilo ').replace(/\bkg\b/g,'kilo');
        const words='(\\d{1,2}|una?|uno|dos|tres|cuatro|cinco|seis|siete|ocho)';
        const mixed=new RegExp('(?:\\b'+words+'\\s+)?(?:kilos?\\s+(?:combinados?|surtidos?)|surtido\\s+de\\s+4|de\\s+cada\\s+(?:uno|una|sabor))\\b','g');
        const rest=normalized.replace(mixed,(_,qty)=>{combo+=qty?toInt(qty):1;return ' ';});
        const flavors={ajo:'ajo',xcatik:'(?:chile\\s+)?(?:xcatik|xkatik|xcatick|chile\\s*amarillo)',chipotle:'chipotle',queso:'queso(?:\\s*(?:de\\s*)?bola)?'};
        for(const [id,name] of Object.entries(flavors)){
          const size='(medios?(?:\\s+kilos?)?|kilos?|litros?|cuartos?)';
          const rx=new RegExp('(?:^|\\b)'+words+'?\\s*(?:vasos?\\s+|dips?\\s+)?(?:de\\s+)?'+size+'?\\s*(?:de\\s+)?(?:dip\\s+de\\s+)?'+name+'\\b(?:\\s+de\\s+'+size+')?','gi');
          let match;
          while((match=rx.exec(rest))!==null){
            const unit=match[2]||match[3]||'cuarto';
            const field=/medio/.test(unit)?'s500':/kilo|litro/.test(unit)?'s1000':'s250';
            matrix[id][field]+=match[1]?toInt(match[1]):1;
          }
        }
        // Detect colonia / zone
        let colonia = '', zone = 'Mérida (envío)';
        if (/recog|paso\s+por|chenku/.test(lower) && !/envio|viene|trae/.test(lower)) {
          colonia = 'Chenkú'; zone = 'Recoge en Chenkú';
        } else {
          const colMatch = text.match(/(?:en|por|x|colonia|fracc\.?|ampliaci[oó]n)\s+([A-ZÁÉÍÓÚÑa-záéíóúñ0-9\s]{3,35}?)(?:[?,.\n]|$|a las)/i);
          if (colMatch) {
            colonia = colMatch[1].trim().replace(/^(la|el)\s+/i, '');
            if (/ampliaci[oó]n/i.test(colMatch[0]) && !/ampliaci[oó]n/i.test(colonia)) colonia = 'Ampliación ' + colonia;
          }
          if (/caucel|americas|santa fe|tixcacal|opichen|cholul|conkal|kanasin/.test(lower)) {
            zone = 'Fuera de periférico / Caucel';
          }
        }
        // Detect time
        let time = '';
        const tMatch = lower.match(/(?:a\s+las\s+|\b(?=\d{1,2}(?::|\s*(?:am|pm))))(\d{1,2})(?::([0-5]\d))?\s*(pm|am|de\s+la\s+tarde|de\s+la\s+noche)?/);
        if (tMatch && (tMatch[2] || tMatch[3] || /a\s+las/.test(tMatch[0]))) {
          let h = parseInt(tMatch[1], 10);
          const min = tMatch[2] || '00';
          if (h >= 1 && h <= 11 && (/pm|tarde|noche/.test(tMatch[3] || '') || (!tMatch[3] && h <= 7))) h += 12;
          if(h===12 && tMatch[3]==='am') h=0;
          if (h >= 0 && h <= 23) time = String(h).padStart(2, '0') + ':' + min;
        }
        return { combo, matrix, colonia, zone, time };
      }
      // ---- VALIDATION, WA MESSAGES & ROUTE ----
      function getIncompleteReasons(ord) {
        const miss = [];
        if (!ord.payment) miss.push('forma de pago');
        if (!ord.time) miss.push('hora');
        if (ord.zone !== 'Recoge en Chenkú' && !(ord.address || ord.colonia)) miss.push('dirección');
        return miss;
      }
      function describeOrderItems(ord) {
        const parts = [];
        if (ord.combo > 0) parts.push(`${ord.combo} Kilo combinado`);
        DISPLAY_FLAVORS.forEach(f => {
          const m = ord.matrix[f.id];
          if (m.s250 > 0) parts.push(`${m.s250}× ${f.name} 250g`);
          if (m.s500 > 0) parts.push(`${m.s500}× ${f.name} 1/2kg`);
          if (m.s1000 > 0) parts.push(`${m.s1000}× ${f.name} 1kg`);
        });
        return parts.join(', ');
      }
      function waLink(phone, text) {
        const clean = String(phone || '').replace(/\D/g, '');
        const num = clean.length === 10 ? '52' + clean : clean;
        return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
      }
      function buildOrderWaMsg(ord, kind) {
        const m = orderMetrics(ord);
        if (kind === 'en_camino') return `¡Ya voy en camino con su pedido! 🛵😃 Llego en unos minutos. Para servirle.`;
        if (kind === 'gracias') return `¡Muchas gracias por su compra! 🙌😃 Esperamos que disfruten mucho los dips. Para servirle.`;
        if (kind === 'encuesta') return `¡Hola ${ord.client || ''}! 😃 Gracias por pedir en Dips de Doña Conchy. ¿Nos ayudas con 3 preguntas rápidas? 1) ¿Cuál fue tu sabor favorito? 2) Del 1 al 5, ¿qué calificación nos das? ⭐ 3) ¿Volverías a pedir? ¡Mil gracias!`;
        if (kind === 'recogida_dir') {
          const priv = (state.privatePickupAddress || '').trim();
          return priv
            ? `¡Hola ${ord.client || ''}! 😃 Le comparto nuestra dirección privada para recoger su pedido en Chenkú, Mérida: ${priv}. Por favor avísenos cuando venga en camino 🙌`
            : `¡Hola ${ord.client || ''}! 😃 Su pedido está listo para recoger en Chenkú, Mérida. Avísenos cuando venga en camino para compartirle la dirección exacta 🙌`;
        }
        const when = ord.time ? `${ord.date || state.activeDate} a las ${ord.time}` : `${ord.date || state.activeDate} (horario por definir)`;
        const shipNote = m.shippingFee > 0 ? ` (incluye envío ${money(m.shippingFee)})` : '';
        return `¡Qué tal, buenas tardes! 😃 Su pedido quedó apartado: ${describeOrderItems(ord)} — Total ${money(m.rev)}${shipNote}. Se lo llevamos ${when}. Para servirle 🙌`;
      }
      function classifyZone(ord) {
        const txt = ((ord.colonia || '') + ' ' + (ord.zone || '')).toLowerCase();
        if (ord.zone === 'Recoge en Chenkú' || txt.includes('chenku') || txt.includes('chenkú')) return { rank: 1, label: 'Chenkú / Norte', km: 0.5 };
        if (txt.includes('pensiones') || txt.includes('montejo') || txt.includes('lindavista')) return { rank: 2, label: 'Norte / Poniente', km: 3.5 };
        if (txt.includes('altabrisa') || txt.includes('montebello') || txt.includes('campestre')) return { rank: 3, label: 'Norte / Noreste', km: 7.5 };
        if (txt.includes('caucel') || txt.includes('santa fe') || txt.includes('américas') || txt.includes('tixcacal') || ord.zone === 'Fuera de periférico / Caucel') return { rank: 5, label: 'Fuera de periférico', km: 10.5 };
        return { rank: 4, label: 'Mérida Centro / Oriente', km: 6.0 };
      }
      function buildClientDirectory() {
        const map = Object.create(null);
        const all = [];
        Object.keys(state.days).forEach(dk => (state.days[dk].orders || []).forEach(o => all.push({ ...o, date: o.date || dk })));
        (state.season.orders || []).forEach(o => all.push({ ...o, date: o.date || state.season.deliveryDate || todayISO() }));
        all.forEach(ord => {
          const rawName = (ord.client || '').trim();
          if (!rawName) return;
          const key = rawName.toLowerCase();
          if (!map[key]) {
            map[key] = { key, name: rawName, phone: ord.phone || '', colonia: ord.colonia || '', address: ord.address || '', zone: ord.zone || 'Mérida (envío)', payment: ord.payment || '', orderCount: 0, totalSpent: 0, lastDate: ord.date || '', history: [], flavorCounts: { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 } };
          }
          const c = map[key];
          if (ord.phone) c.phone = ord.phone;
          if (ord.colonia) c.colonia = ord.colonia;
          if (ord.address) c.address = ord.address;
          if (ord.zone) c.zone = ord.zone;
          if (ord.payment) c.payment = ord.payment;
          c.orderCount += 1;
          const ms = orderMetrics(ord);
          c.totalSpent += ms.rev;
          c.history.push({ date: ord.date, items: describeOrderItems(ord), total: ms.rev });
          if (ord.date && (!c.lastDate || ord.date > c.lastDate)) c.lastDate = ord.date;
          const combo = parseInt(ord.combo, 10) || 0;
          DISPLAY_FLAVORS.forEach(f => {
            const m = ord.matrix[f.id] || { s250: 0, s500: 0, s1000: 0 };
            c.flavorCounts[f.id] += combo + (parseInt(m.s250, 10) || 0) + (parseInt(m.s500, 10) || 0) * 2 + (parseInt(m.s1000, 10) || 0) * 4;
          });
        });
        const todayMs = new Date(todayISO() + 'T00:00:00').getTime();
        return Object.values(map).map(c => {
          let fav = 'Surtido', maxV = 0;
          DISPLAY_FLAVORS.forEach(f => { if (c.flavorCounts[f.id] > maxV) { maxV = c.flavorCounts[f.id]; fav = f.name; } });
          const lastMs = c.lastDate ? new Date(c.lastDate + 'T00:00:00').getTime() : todayMs;
          const daysAgo = Math.max(0, Math.floor((todayMs - lastMs) / 86400000));
          c.history.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          return { ...c, favorite: fav, daysAgo, inactive: daysAgo >= 30, note: state.clientNotes[c.key] || '' };
        }).sort((a, b) => b.totalSpent - a.totalSpent);
      }
      // ---- 8. NOTIFICATIONS & BRIEFING ----
      function collectNotifications() {
        const list = [];
        const tmrw = addDaysISO(todayISO(), 1);
        const tmrwOrders = (state.days[tmrw] && state.days[tmrw].orders) || [];
        const unconfTmrw = tmrwOrders.filter(o => o.status === 'pendiente').length;
        if (unconfTmrw > 0) list.push({ type: 'warn', text: `Mañana (${tmrw}) tienes ${unconfTmrw} pedido(s) sin confirmar.`, action: () => { state.activeDate = tmrw; switchView('hoy'); } });
        if (state.season.deadline === todayISO() && state.season.orders.length) {
          list.push({ type: 'danger', text: `Hoy cierra la recepción de pedidos de temporada "${state.season.name}".`, action: () => switchView('temporada') });
        }
        const lowInv = INVENTORY_ITEMS.filter(it => state.inventory.items[it.id].stock <= state.inventory.items[it.id].min);
        if (lowInv.length > 0) list.push({ type: 'danger', text: `Inventario crítico: ${lowInv.length} insumo(s) bajo mínimo (${lowInv.slice(0, 2).map(x => x.name).join(', ')}).`, action: () => switchView('inventario') });
        const dormant = buildClientDirectory().filter(c => c.inactive);
        if (dormant.length > 0) list.push({ type: 'info', text: `${dormant.length} cliente(s) llevan más de 30 días sin pedir.`, action: () => { state.filterInactiveClients = true; switchView('clientes'); } });
        const daysSinceExport = Math.floor((Date.now() - (state.lastExportAt || state.createdAt || Date.now())) / 86400000);
        if (state.backupReminderDays && daysSinceExport >= state.backupReminderDays) list.push({ type: 'warn', text: `Llevas ${daysSinceExport} días sin exportar un respaldo JSON de tus datos.`, action: () => document.getElementById('backupModal').classList.remove('hidden') });
        // Weekly waste > 5% alert
        const wm = computeWeeklyWasteStats();
        if (wm.pct > 5) {
          list.push({ type: 'danger', text: `Merma semanal alta (${wm.pct.toFixed(1)}%): superó el 5% de la producción (costo est. ${money(wm.cost)}).`, action: () => { state.invSubMode = 'waste'; switchView('inventario'); } });
        }
        const soonLots = getExpiringSoonLots();
        if (soonLots.length > 0) {
          list.push({ type: 'danger', text: `${soonLots.length} lote(s) caducan en 3 días o menos. Revisa Lotes y Calidad.`, action: () => { state.invSubMode = 'lots'; switchView('inventario'); } });
        }
        const spikedSupps = getSpikedSuppliers();
        if (spikedSupps.length > 0) {
          list.push({ type: 'warn', text: `Alerta de proveedor: ${spikedSupps[0].product} subió más de 10% en ${spikedSupps[0].supplier}.`, action: () => { state.invSubMode = 'supp'; switchView('inventario'); } });
        }
        const dueRems = (state.reminders || []).filter(r => !r.done && r.date <= todayISO());
        if (dueRems.length > 0) {
          list.push({ type: 'info', text: `Tienes ${dueRems.length} recordatorio(s) programado(s) para hoy o pendientes.`, action: () => { state.calSubMode = 'reminders'; switchView('calendario'); } });
        }
        return list;
      }
      // ---- 3. AUTO-GENERATE RECURRING ORDERS ----
      function generateRecurringForDate(dateStr, silent) {
        const p = dateStr.split('-').map(Number);
        const dow = new Date(p[0], p[1] - 1, p[2]).getDay();
        const day = getDay(dateStr);
        let added = 0;
        (state.recurring || []).forEach(r => {
          if (!r.active || Number(r.dayOfWeek) !== dow) return;
          const exists = day.orders.some(o => o.recurringId === r.id || (o.client || '').toLowerCase() === (r.client || '').toLowerCase());
          if (exists) return;
          const matrix = emptyMatrix();
          let combo = 0;
          if (r.pack === 'combo1') combo = 1;
          else if (r.pack === 'combo2') combo = 2;
          else if (r.pack === 'xcatik1k') matrix.xcatik.s1000 = 1;
          else if (r.pack === 'queso1k') matrix.queso.s1000 = 1;
          const ord = {
            id: 'ord-rec-' + Date.now() + '-' + added,
            recurringId: r.id, date: dateStr, client: r.client, phone: r.phone || '',
            colonia: r.colonia || '', address: '', time: '', zone: 'Mérida (envío)',
            payment: r.payment || 'Efectivo', deposit: 0, status: 'pendiente', combo, matrix,
          };
          day.orders.unshift(ord);
          takeStock(ord);
          added++;
        });
        if (added > 0) {
          saveState();
          if (!silent) toast(`Se generaron ${added} pedido(s) recurrente(s) para ${dateStr}`);
        } else if (!silent) {
          toast('No hay pedidos recurrentes pendientes para esta fecha.');
        }
      }
      // ---- RENDERERS ----
      function renderNavBadges() {
        const day = getDay(state.activeDate);
        document.getElementById('navBadgeUnpaid').textContent = day.orders.filter(o => orderMetrics(o).balance > 0).length;
        document.getElementById('navBadgeRoute').textContent = day.orders.filter(o => o.zone !== 'Recoge en Chenkú').length;
        document.getElementById('navBadgeSeason').textContent = state.season.orders.length;
        const lowCount = INVENTORY_ITEMS.filter(it => state.inventory.items[it.id].stock <= state.inventory.items[it.id].min).length;
        const lowB = document.getElementById('navBadgeLowStock');
        lowB.textContent = lowCount; lowB.classList.toggle('hidden', lowCount === 0); lowB.classList.toggle('pill-alert', lowCount > 0);
        const inactCount = buildClientDirectory().filter(c => c.inactive).length;
        const inB = document.getElementById('navBadgeInactive');
        inB.textContent = inactCount; inB.classList.toggle('hidden', inactCount === 0); inB.classList.toggle('pill-alert', inactCount > 0);
        const notifs = collectNotifications();
        const nb = document.getElementById('notifCountBadge');
        nb.textContent = notifs.length; nb.classList.toggle('hidden', notifs.length === 0);
      }
      function renderHoyAlerts() {
        const day = getDay(state.activeDate);
        const alerts = [];
        const counts = Object.create(null);
        day.orders.forEach(o => { const k = (o.client || '').trim().toLowerCase(); if (k) counts[k] = (counts[k] || 0) + 1; });
        const dups = Object.keys(counts).filter(k => counts[k] > 1);
        if (dups.length > 0) alerts.push(`<div class="alert alert-danger">Posible pedido duplicado hoy para: <strong>${dups.map(esc).join(', ')}</strong>.</div>`);
        document.getElementById('hoyAlertsStack').innerHTML = alerts.join('');
      }
      function renderQuickPanel() {
        const day = getDay(state.activeDate);
        document.getElementById('inputQuickCombo').value = day.quickCombo || 0;
        document.getElementById('quickMatrix').innerHTML = DISPLAY_FLAVORS.map(f => {
          const m = day.quickMatrix[f.id];
          return `
            <div class="flavor-row">
              <div style="display:flex; align-items:center; gap:8px; min-width:130px;">
                <span class="dot" style="background:${f.color};"></span>
                <div><div class="fw-bold text-sm">${f.name}</div><div class="text-xs muted">${f.desc}</div></div>
              </div>
              <div class="sizes-3">
                ${SIZES.map(s => `
                  <div class="size-box">
                    <div class="lbl">${s.label}</div><div class="prc">${money(listPrice(s.id))}</div>
                    <div class="stepper" style="width:100%; justify-content:space-between;">
                      <button type="button" class="stepper-btn" data-act="qstep" data-f="${f.id}" data-s="${s.id}" data-d="-1">−</button>
                      <input type="number" min="0" max="999" value="${m[s.id]}" data-act="qinp" data-f="${f.id}" data-s="${s.id}" class="stepper-input" />
                      <button type="button" class="stepper-btn plus" data-act="qstep" data-f="${f.id}" data-s="${s.id}" data-d="1">+</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('');
      }
      function renderOrderFormSteppers(targetId, formObj, prefix) {
        document.getElementById(targetId).innerHTML = DISPLAY_FLAVORS.map(f => `
          <div class="card-tight" style="background:var(--surface-2); border-radius:12px; border:1px solid var(--border);">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px;">
              <span class="dot" style="background:${f.color};"></span>
              <span class="fw-bold text-xs">${f.name}</span>
            </div>
            <div class="sizes-3" style="min-width:0;">
              ${SIZES.map(s => `
                <div style="background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:4px; text-align:center;">
                  <div style="font-size:10px; font-weight:700; color:var(--muted); margin-bottom:3px;">${s.label} · ${money(listPrice(s.id,prefix==='sf'?state.season.deliveryDate:state.activeDate))}</div>
                  <div style="display:flex; align-items:center; justify-content:space-between;">
                    <button type="button" class="stepper-btn" style="width:30px; height:30px; font-size:16px;" data-act="${prefix}-step" data-f="${f.id}" data-s="${s.id}" data-d="-1">−</button>
                    <span class="fw-bold text-sm">${formObj.matrix[f.id][s.id]}</span>
                    <button type="button" class="stepper-btn plus" style="width:30px; height:30px; font-size:16px;" data-act="${prefix}-step" data-f="${f.id}" data-s="${s.id}" data-d="1">+</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('');
      }
      function updateOrderFormValidation(isSeason) {
        const formObj = isSeason ? seasonForm : orderForm;
        document.getElementById(isSeason?'sfCombo':'fCombo').closest('.stepper').previousElementSibling.lastElementChild.textContent =
          money(listPrice('combo',isSeason?state.season.deliveryDate:state.activeDate))+' · 4 vasos de 250 g';
        const zoneEl = document.getElementById(isSeason ? 'sfZone' : 'fZone');
        const totalEl = document.getElementById(isSeason ? 'sfTotalPreview' : 'fTotalPreview');
        const boxEl = document.getElementById(isSeason ? 'seasonValidationBox' : 'orderValidationBox');
        const m = orderMetrics({ zone: zoneEl.value, combo: formObj.combo, matrix: formObj.matrix, date: isSeason ? state.season.deliveryDate : state.activeDate });
        totalEl.textContent = money(m.rev);
        if (!isSeason) document.getElementById('feeDetail').textContent = m.shippingFee ? 'Con envío de ' + money(m.shippingFee) : 'Total';
        if (!isSeason) {
          const promoEl = document.getElementById('orderPromoPreview');
          if (m.discount > 0) {
            promoEl.classList.remove('hidden');
            promoEl.textContent = `Promoción aplicada (${m.appliedNames.join(', ')}): −${money(m.discount)} (antes ${money(m.baseRev)})`;
          } else promoEl.classList.add('hidden');
        }
        const v = !m.rev ? null : {type:'ok',text:zoneEl.value === 'Recoge en Chenkú' ? 'Recoge en Chenkú · Sin envío' : m.shippingFee ? 'Envío incluido en el total · ' + money(m.shippingFee) : 'Envío gratis'};
        if (!v) { boxEl.className = 'hidden'; boxEl.textContent = ''; }
        else { boxEl.className = v.type === 'danger' ? 'alert alert-danger' : 'alert alert-ok'; boxEl.textContent = v.text; }
        if (!isSeason) {
          const nameVal = document.getElementById('fClient').value.trim().toLowerCase();
          const dupEl = document.getElementById('orderDupWarning');
          const exists = nameVal && getDay(state.activeDate).orders.some(o => (o.client || '').trim().toLowerCase() === nameVal);
          dupEl.classList.toggle('hidden', !exists);
          if (exists) dupEl.textContent = `"${document.getElementById('fClient').value.trim()}" ya tiene un pedido registrado en esta fecha.`;
        }
      }
      function renderOrderCard(ord, isSeason) {
        const st = STATUSES.find(s => s.id === ord.status) || STATUSES[0];
        const m = orderMetrics(ord);
        const dim = (ord.status === 'entregado' || ord.status === 'pagado') ? 'done-dim' : '';
        
        const miss = getIncompleteReasons(ord);
        const scope = isSeason ? 'season' : 'day';
        const hasPhone = String(ord.phone || '').replace(/\D/g, '').length >= 7;
        let waKind = 'confirm', waLabel = 'WhatsApp: Confirmar';
        if (ord.status === 'en_ruta') { waKind = 'en_camino'; waLabel = 'WhatsApp: En camino'; }
        else if (ord.status === 'entregado' || ord.status === 'pagado') { waKind = 'gracias'; waLabel = 'WhatsApp: Gracias'; }
        // Inline +/- item chips (compact)
        const chips = [];
        if ((parseInt(ord.combo, 10) || 0) > 0) {
          chips.push(`<span class="inline-qty-chip"><span>Combo 1kg</span><button type="button" class="inline-qty-btn" data-iq-scope="${scope}" data-iq-id="${ord.id}" data-iq-type="combo" data-iq-d="-1" aria-label="Restar combo">−</button><strong>${ord.combo}</strong><button type="button" class="inline-qty-btn" data-iq-scope="${scope}" data-iq-id="${ord.id}" data-iq-type="combo" data-iq-d="1" aria-label="Sumar combo">+</button></span>`);
        }
        DISPLAY_FLAVORS.forEach(f => {
          const fm = (ord.matrix && ord.matrix[f.id]) || {};
          SIZES.forEach(sz => {
            const q = parseInt(fm[sz.id], 10) || 0;
            if (q > 0) {
              chips.push(`<span class="inline-qty-chip"><span>${f.name} ${sz.label}</span><button type="button" class="inline-qty-btn" data-iq-scope="${scope}" data-iq-id="${ord.id}" data-iq-type="item" data-iq-f="${f.id}" data-iq-s="${sz.id}" data-iq-d="-1" aria-label="Restar">−</button><strong>${q}</strong><button type="button" class="inline-qty-btn" data-iq-scope="${scope}" data-iq-id="${ord.id}" data-iq-type="item" data-iq-f="${f.id}" data-iq-s="${sz.id}" data-iq-d="1" aria-label="Sumar">+</button></span>`);
            }
          });
        });
        const statusOpts = STATUSES.map(s => `<option value="${s.id}" ${s.id === ord.status ? 'selected' : ''}>${s.label}</option>`).join('');
        const payOpts = ['', 'Efectivo', 'Transferencia'].map(p => `<option value="${p}" ${(ord.payment || '') === p ? 'selected' : ''}>${p || 'Por definir'}</option>`).join('');
        // Single primary action per card (next logical step)
        let primaryBtn = `<button type="button" class="btn btn-xs btn-outline" data-act="dup-order" data-scope="${scope}" data-id="${ord.id}">Repetir pedido</button>`;
        if (ord.status !== 'entregado' && ord.status !== 'pagado') {
          primaryBtn = `<button type="button" class="btn btn-xs btn-primary" data-act="mark-delivered" data-scope="${scope}" data-id="${ord.id}">Marcar entregado</button>`;
        } else if (ord.status === 'entregado') {
          primaryBtn = `<button type="button" class="btn btn-xs btn-ok" data-act="mark-paid" data-scope="${scope}" data-id="${ord.id}">Marcar pagado</button>`;
        }
        const metaParts = [
          esc(ord.colonia || ord.zone),
          ord.time ? esc(ord.time) : '',
          ord.payment ? esc(ord.payment) : '',
          (Number(ord.deposit) > 0 && ord.status !== 'pagado') ? `Anticipo ${money(ord.deposit)}` : ''
        ].filter(Boolean);
        return `
          <div class="order-item ${dim}">
            <div class="row-between" style="gap:10px; align-items:flex-start;">
              <div style="flex:1; min-width:0;">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                  <span class="fw-bold" style="font-size:14.5px;">${esc(ord.client)}</span>
                  <select class="inline-ctrl" data-il-scope="${scope}" data-il-id="${ord.id}" data-il-field="status" aria-label="Estado de ${esc(ord.client)}">${statusOpts}</select>
                  ${m.discount > 0 ? `<span class="badge st-en_preparacion">−${money(m.discount)}</span>` : ''}
                  ${m.shippingFee > 0 ? `<span class="badge st-en_ruta">+Envío ${money(m.shippingFee)}</span>` : ''}
                </div>
                <div class="order-meta-line">${metaParts.join(' · ')}${ord.address ? ' — ' + esc(ord.address) : ''}</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; align-items:center;">
                  ${chips.join('')}
                </div>
              </div>
              <div style="text-align:right; flex-shrink:0;">
                <div style="font-size:17px; font-weight:800; color:var(--vino);">${money(m.rev)}</div>
                <div class="text-xs muted">${m.cups} vaso(s)</div>
              </div>
            </div>
            ${miss.length ? `<div class="text-xs muted mt-2">Falta completar: ${miss.join(', ')}</div>` : ''}
            <div class="order-actions-row">
              ${primaryBtn}
              <details class="card-more-menu">
                <summary class="btn btn-xs btn-outline">Más ▾</summary>
                <div class="more-popover">
                  ${ord.status !== 'pagado' && ord.status !== 'entregado' ? `<button type="button" class="more-item" data-act="mark-paid" data-scope="${scope}" data-id="${ord.id}"><span>Marcar pagado</span></button>` : ''}
                  ${hasPhone ? `<a href="${waLink(ord.phone, buildOrderWaMsg(ord, waKind))}" target="_blank" rel="noopener" class="more-item"><span>${waLabel}</span></a>` : ''}
                  ${hasPhone && (ord.status === 'entregado' || ord.status === 'pagado') ? `<a href="${waLink(ord.phone, buildOrderWaMsg(ord, 'encuesta'))}" target="_blank" rel="noopener" class="more-item"><span>Enviar encuesta WA</span></a>` : ''}
                  ${hasPhone && ord.zone === 'Recoge en Chenkú' ? `<a href="${waLink(ord.phone, buildOrderWaMsg(ord, 'recogida_dir'))}" target="_blank" rel="noopener" class="more-item"><span>Enviar dir. recogida</span></a>` : ''}
                  ${(/^https:\/\//i.test(ord.payLink || '')) ? `<a href="${esc(ord.payLink)}" target="_blank" rel="noopener" class="more-item"><span>Abrir link de cobro</span></a>` : ''}
                  <div class="more-sep"></div>
                  <div class="more-inline-row"><span>Pago</span><select class="inline-ctrl" data-il-scope="${scope}" data-il-id="${ord.id}" data-il-field="payment">${payOpts}</select></div>
                  <div class="more-inline-row"><span>Hora</span><input type="time" class="inline-ctrl" value="${esc(ord.time || '')}" data-il-scope="${scope}" data-il-id="${ord.id}" data-il-field="time" /></div>
                  ${ord.status !== 'pagado' ? `<div class="more-inline-row"><span>Anticipo $</span><input type="number" min="0" step="10" value="${Number(ord.deposit) || 0}" class="inline-ctrl" style="width:68px; text-align:right;" data-il-scope="${scope}" data-il-id="${ord.id}" data-il-field="deposit" /></div>` : ''}
                  <div class="more-sep"></div>
                  <button type="button" class="more-item" data-act="dup-order" data-scope="${scope}" data-id="${ord.id}"><span>Repetir pedido</span></button>
                  <button type="button" class="more-item" data-act="edit-order" data-scope="${scope}" data-id="${ord.id}"><span>Editar datos completos</span></button>
                  <button type="button" class="more-item danger" data-act="del-order" data-scope="${scope}" data-id="${ord.id}"><span>Borrar pedido</span></button>
                </div>
              </details>
            </div>
          </div>
        `;
      }
      function renderOrdersList() {
        const day = getDay(state.activeDate);
        document.getElementById('todayOrdersCount').textContent = day.orders.length;
        const unpaid = day.orders.filter(o => orderMetrics(o).balance > 0);
        const unpaidTotal = unpaid.reduce((s, o) => s + orderMetrics(o).balance, 0);
        const banner = document.getElementById('unpaidBanner');
        banner.textContent = `${unpaid.length} por cobrar (${money(unpaidTotal)})`;
        banner.className = unpaid.length > 0 ? 'badge st-pendiente' : 'badge st-entregado';
        const displayed = day.orders.filter(o=> filterMode === 'due' ? orderMetrics(o).balance>0 : filterMode === 'pending' ? !['entregado','pagado'].includes(o.status) : true);
        document.getElementById('filters').classList.toggle('hidden',day.orders.length === 0);
        document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b.dataset.filter===filterMode));
        document.getElementById('ordersList').innerHTML = displayed.length === 0
          ? `<div class="text-sm muted" style="text-align:center; padding:18px;">${day.orders.length ? 'Sin pedidos en este filtro.' : '<div class="emptyArt"><svg viewBox="0 0 120 74" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14 64h92M35 63Q17 56 17 37Q60 49 103 37Q101 57 85 63Z" fill="#f6d28e"/><path d="M18 35Q32 21 52 27T78 23Q89 22 101 34M67 26L94 5Q103 1 102 10L81 25"/><path d="M38 26Q23 24 21 10Q38 12 38 26ZM41 25Q40 12 54 9Q53 20 41 25Z" fill="#abc691"/></svg></div><b>Sin pedidos para esta fecha</b><div>Usa Nuevo pedido o pega un mensaje de WhatsApp.</div>'}</div>`
          : displayed.map(o => renderOrderCard(o, false)).join('');
      }
      function renderHoySummary() {
        const p = currentHoyProduction();
        const day = getDay(state.activeDate);
        document.getElementById('kpiRevenue').textContent = money(p.totalRevenue);
        document.getElementById('kpiProfitLine').textContent = `Ganancia neta est.: ${money(p.netProfit)} (Costo: ${money(p.totalCost)})`;
        document.getElementById('kpiLiters').textContent = fmtLiters(p.totalLiters);
        document.getElementById('kpiCups').textContent = p.cups.total;
        document.getElementById('kpiBread').textContent = p.bread;
        document.getElementById('badgeTotalLiters').textContent = p.totalLiters.toFixed(2) + ' L';
        document.getElementById('corteCash').textContent = money(p.cashPaid);
        document.getElementById('corteTransfer').textContent = money(p.transferPaid);
        document.getElementById('cortePending').textContent = money(p.unpaidAmount);
        const maxL = Math.max(0.25, ...DISPLAY_FLAVORS.map(f => p.flavors[f.id].liters));
        document.getElementById('outFlavors').innerHTML = DISPLAY_FLAVORS.map(f => {
          const fo = p.flavors[f.id];
          const pct = fo.liters > 0 ? Math.max(6, Math.round((fo.liters / maxL) * 100)) : 0;
          const pieces = [];
          if (fo.q250 > 0) pieces.push(`${fo.q250}× 1/4 L`);
          if (fo.q500 > 0) pieces.push(`${fo.q500}× 1/2 L`);
          if (fo.q1000 > 0) pieces.push(`${fo.q1000}× 1 L`);
          return `
            <div>
              <div class="row-between text-sm" style="margin-bottom:4px;">
                <div style="display:flex; align-items:center; gap:6px;">
                  <span class="dot" style="background:${f.color};"></span>
                  <span class="fw-bold">${f.name}</span>
                  <span class="text-xs muted">${pieces.length ? '(' + pieces.join(', ') + ')' : 'Sin pedidos'}</span>
                </div>
                <span class="fw-bold" style="color:var(--vino);">${fmtLiters(fo.liters)}</span>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${f.color};"></div></div>
            </div>
          `;
        }).join('');
        document.getElementById('ingPhilaOut').textContent = `${(p.totalLiters * (Number(state.inventory.philaPerLiter) || 0)).toFixed(1)} barras`;
        document.getElementById('ingLalaOut').textContent = `${(p.totalLiters * (Number(state.inventory.lalaPerLiter) || 0)).toFixed(2)} L`;
        document.getElementById('prodPhilaRate').value = state.inventory.philaPerLiter;
        document.getElementById('prodLalaRate').value = state.inventory.lalaPerLiter;
        document.getElementById('prepTimeEstimate').textContent = `~${p.totalLiters > 0 ? Math.round(15 + p.totalLiters * 12) : 0} min`;
        const checkItems = [];
        FLAVORS.slice().sort((a, b) => a.prepOrder - b.prepOrder).forEach(f => {
          const fo = p.flavors[f.id];
          if (fo.q250 > 0) checkItems.push({ key: `${f.id}_s250`, label: `${f.name} — 250 g (1/4 L)`, qty: `${fo.q250} vaso(s)` });
          if (fo.q500 > 0) checkItems.push({ key: `${f.id}_s500`, label: `${f.name} — 1/2 kg (1/2 L)`, qty: `${fo.q500} vaso(s)` });
          if (fo.q1000 > 0) checkItems.push({ key: `${f.id}_s1000`, label: `${f.name} — 1 kg (1 L)`, qty: `${fo.q1000} vaso(s)` });
        });
        const doneCount = checkItems.filter(ci => day.checklist[ci.key]).length;
        const pctDone = checkItems.length ? Math.round((doneCount / checkItems.length) * 100) : 0;
        document.getElementById('checklistPctBadge').textContent = `${pctDone}% (${doneCount}/${checkItems.length})`;
        document.getElementById('checklistBar').style.width = pctDone + '%';
        const activeNames = FLAVORS.slice().sort((a, b) => a.prepOrder - b.prepOrder).filter(f => p.flavors[f.id].liters > 0).map(f => f.name);
        document.getElementById('prepOrderTip').innerHTML = activeNames.length
          ? `<strong>Orden sugerido:</strong> ${activeNames.join(' → ')} (suaves primero; tatemar xcatik al inicio).`
          : 'Agrega pedidos para generar el orden sugerido.';
        document.getElementById('prodChecklist').innerHTML = checkItems.length === 0
          ? `<div class="text-xs muted">Sin lotes pendientes.</div>`
          : checkItems.map(ci => {
            const ch = !!day.checklist[ci.key];
            return `<label class="check-row ${ch ? 'checked' : ''}"><span style="display:flex; align-items:center; gap:8px;"><input type="checkbox" data-act="toggle-check" data-key="${ci.key}" ${ch ? 'checked' : ''} /><span class="text-sm fw-bold">${ci.label}</span></span><span class="badge" style="background:var(--surface); color:var(--vino);">${ci.qty}</span></label>`;
          }).join('');
        document.getElementById('outCup250').textContent = p.cups.s250;
        document.getElementById('outCup500').textContent = p.cups.s500;
        document.getElementById('outCup1000').textContent = p.cups.s1000;
        document.getElementById('outLids').textContent = p.lids;
        document.getElementById('outBread').textContent = p.bread;
        document.getElementById('btnBread250').className = state.breadMode === 'per250' ? 'btn btn-xs btn-primary' : 'btn btn-xs btn-outline';
        document.getElementById('btnBreadCup').className = state.breadMode === 'perCup' ? 'btn btn-xs btn-primary' : 'btn btn-xs btn-outline';
        document.getElementById('breadRuleHint').textContent = state.breadMode === 'perCup' ? '1 bolsa por cada vaso' : '1 porción c/250 g (1/2 kg = 2, 1 kg = 4)';
        document.getElementById('badgeTotalLabels').textContent = p.cups.total;
        document.getElementById('outLabels').innerHTML = DISPLAY_FLAVORS.map(f => `
          <div class="row-between card-tight" style="background:var(--surface-2); border:1px solid var(--border); border-radius:10px;">
            <span class="text-xs fw-bold">${f.name}</span><span class="fw-bold" style="color:var(--vino); font-size:16px;">${p.flavors[f.id].labels}</span>
          </div>
        `).join('');
      }
      // ---- VIEW 2: RUTA + MODO REPARTIDOR ----
      function getOrderedRouteStops() {
        const day = getDay(state.activeDate);
        let stops = day.orders.slice();
        if (!state.showPickupInRoute) stops = stops.filter(o => o.zone !== 'Recoge en Chenkú');
        stops = stops.map(o => ({ ord: o, z: classifyZone(o) }));
        if (state.routeMode === 'smart') stops.sort((a, b) => (a.z.rank - b.z.rank) || (a.ord.time || '23:59').localeCompare(b.ord.time || '23:59'));
        else stops.sort((a, b) => (a.ord.time || '23:59').localeCompare(b.ord.time || '23:59'));
        let prevKm = 0;
        return stops.map((s, idx) => {
          const m = orderMetrics(s.ord);
          const legKm = idx === 0 ? s.z.km : Math.max(1.5, Math.abs(s.z.km - prevKm) + 1.8);
          prevKm = s.z.km;
          return { ...s, m, legKm: Number(legKm.toFixed(1)) };
        });
      }
      function renderRoute() {
        document.getElementById('routeDateTitle').textContent = `Entregas del ${state.activeDate}`;
        document.getElementById('chkShowPickupInRoute').checked = !!state.showPickupInRoute;
        document.getElementById('btnRouteSmart').className = state.routeMode === 'smart' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('btnRouteTime').className = state.routeMode === 'time' ? 'seg-btn active' : 'seg-btn';
        const enriched = getOrderedRouteStops();
        let totalPieces = 0, cashDue = 0, transPaid = 0, totalKm = 0;
        enriched.forEach(item => {
          totalPieces += item.m.cups; totalKm += item.legKm;
          if (item.ord.status === 'pagado' && item.ord.payment === 'Transferencia') transPaid += item.m.rev;
          if (item.ord.status !== 'pagado' && item.ord.payment !== 'Transferencia') cashDue += item.m.balance;
        });
        document.getElementById('routeStopsPieces').textContent = `${enriched.length} / ${totalPieces}`;
        document.getElementById('routeDistTime').textContent = `${totalKm.toFixed(1)} km · ~${enriched.length ? Math.round(totalKm * 3.2 + enriched.length * 5) : 0} min`;
        document.getElementById('routeCashDue').textContent = money(cashDue);
        document.getElementById('routeTransPaid').textContent = money(transPaid);
        const el = document.getElementById('routeList');
        if (enriched.length === 0) {
          el.innerHTML = `<div class="card text-sm muted" style="text-align:center;">No hay entregas programadas para el ${state.activeDate}.</div>`;
          return;
        }
        el.innerHTML = enriched.map((item, idx) => {
          const { ord, z, m, legKm } = item;
          const st = STATUSES.find(s => s.id === ord.status) || STATUSES[0];
          const dim = (ord.status === 'entregado' || ord.status === 'pagado') ? 'done-dim' : '';
          const hasPhone = String(ord.phone || '').replace(/\D/g, '').length >= 7;
          const mapsQ = encodeURIComponent([ord.address, ord.colonia, 'Mérida, Yucatán'].filter(Boolean).join(', '));
          const payBadge = (ord.status === 'pagado' && ord.payment === 'Transferencia')
            ? `<span class="badge st-entregado">Transf. pagada</span>`
            : `<span class="badge st-pendiente">${esc(ord.payment || 'Por definir')}: ${money(m.balance)}</span>`;
          return `
            <div class="card order-item ${dim} stack-sm">
              <div class="row-between">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <span class="badge" style="background:var(--vino); color:#FFF;">#${idx + 1} · ${esc(ord.time || 'Sin hora')}</span>
                  <span class="fw-bold">${esc(ord.client)}</span>
                  <span class="badge st-${st.id}">${st.label}</span>
                  <span class="text-xs muted">~${legKm} km · ${z.label}</span>
                </div>
                ${payBadge}
              </div>
              <div class="text-sm"><strong>${esc(ord.colonia || ord.zone)}</strong>${ord.address ? ' — ' + esc(ord.address) : ''}</div>
              <div class="text-xs muted">${esc(describeOrderItems(ord))} (${m.cups} vaso${m.cups === 1 ? '' : 's'})</div>
              <div class="row-between" style="gap:8px; margin-top:4px;">
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  <a href="https://www.google.com/maps/search/?api=1&query=${mapsQ}" target="_blank" rel="noopener" class="btn btn-sm btn-maps">Abrir Maps</a>
                  ${hasPhone ? `<a href="${waLink(ord.phone, buildOrderWaMsg(ord, 'en_camino'))}" target="_blank" rel="noopener" class="btn btn-sm btn-wa">WA En camino</a>` : `<span class="text-xs muted">Sin WhatsApp</span>`}
                </div>
                <button type="button" class="btn btn-sm btn-primary" data-act="advance-status" data-scope="day" data-id="${ord.id}">${st.nextLabel}</button>
              </div>
            </div>
          `;
        }).join('');
      }
      function renderMotoMode() {
        const stops = getOrderedRouteStops();
        const body = document.getElementById('motoCardBody');
        if (stops.length === 0) {
          document.getElementById('motoProgress').textContent = 'Sin entregas pendientes';
          body.innerHTML = `<div style="text-align:center; padding:40px 10px; font-size:20px; font-weight:800;">Todas las entregas terminadas.</div>`;
          return;
        }
        if (motoIndex >= stops.length) motoIndex = 0;
        const item = stops[motoIndex];
        const { ord, m } = item;
        document.getElementById('motoProgress').textContent = `Parada ${motoIndex + 1} de ${stops.length} · ${ord.time || 'Sin hora'}`;
        const mapsQ = encodeURIComponent([ord.address, ord.colonia, 'Mérida, Yucatán'].filter(Boolean).join(', '));
        const hasPhone = String(ord.phone || '').replace(/\D/g, '').length >= 7;
        const payText = ord.status === 'pagado' ? 'YA PAGADO' : `COBRAR ${money(m.balance)} (${(ord.payment || 'EFECTIVO').toUpperCase()})`;
        body.innerHTML = `
          <div>
            <div style="font-size:28px; font-weight:900; line-height:1.1;">${esc(ord.client)}</div>
            <div style="font-size:19px; color:#FACC15; font-weight:800; margin-top:8px;">${esc(ord.colonia || ord.zone)}</div>
            <div style="font-size:16px; color:#E5E5E5; margin-top:4px;">${esc(ord.address || 'Ver referencia en WhatsApp')}</div>
            <div style="margin-top:14px; padding:12px; border-radius:12px; background:#262626; font-size:16px; font-weight:700;">${esc(describeOrderItems(ord))}</div>
            <div style="margin-top:12px; padding:12px; border-radius:12px; background:${ord.status === 'pagado' ? '#14532D' : '#7C2D12'}; font-size:20px; font-weight:900; text-align:center;">${payText}</div>
          </div>
          <div class="stack-sm">
            <a href="https://www.google.com/maps/search/?api=1&query=${mapsQ}" target="_blank" rel="noopener" class="moto-btn" style="background:#2563EB; color:#FFF;">ABRIR GOOGLE MAPS</a>
            ${hasPhone ? `<a href="${waLink(ord.phone, buildOrderWaMsg(ord, 'en_camino'))}" target="_blank" rel="noopener" class="moto-btn" style="background:#16A34A; color:#FFF;">WHATSAPP: YA VOY EN CAMINO</a>` : ''}
            <div class="grid-2" style="gap:10px;">
              <button type="button" class="moto-btn" style="background:#FACC15; color:#000;" data-act="moto-delivered" data-id="${ord.id}">ENTREGADO</button>
              <button type="button" class="moto-btn" style="background:#22C55E; color:#000;" data-act="moto-paid" data-id="${ord.id}">COBRADO</button>
            </div>
            <div class="row-between mt-2">
              <button type="button" class="btn btn-sm" style="background:#262626; color:#FFF; flex:1;" data-act="moto-prev">Anterior</button>
              <button type="button" class="btn btn-sm" style="background:#262626; color:#FFF; flex:1;" data-act="moto-next">Siguiente parada</button>
            </div>
          </div>
        `;
      }
      // ---- VIEW 3: CALENDARIO Y RECURRENTES ----
      function renderCalendar() {
        document.getElementById('calSubMonth').className = state.calSubMode === 'month' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('calSubWeek').className = state.calSubMode === 'week' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('calSubRecur').className = state.calSubMode === 'recur' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('calSubRem').className = state.calSubMode === 'reminders' ? 'seg-btn active' : 'seg-btn';
        const isRecur = state.calSubMode === 'recur';
        const isRem = state.calSubMode === 'reminders';
        document.getElementById('panelCalGrid').classList.toggle('hidden', isRecur || isRem);
        document.getElementById('calMonthNav').classList.toggle('hidden', isRecur || isRem);
        document.getElementById('panelRecurring').classList.toggle('hidden', !isRecur);
        document.getElementById('panelCalReminders').classList.toggle('hidden', !isRem);
        if (isRem) { renderRemindersAnd7Days(); return; }
        if (isRecur) {
          const daysNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
          const packLabels = { combo1: '1 Kilo combinado ($200)', combo2: '2 Kilos combinados ($400)', xcatik1k: '1 kg Chile Xcatik ($200)', queso1k: '1 kg Queso de bola ($200)' };
          document.getElementById('recurringList').innerHTML = state.recurring.length === 0
            ? `<div class="card text-sm muted">No hay pedidos semanales programados.</div>`
            : state.recurring.map(r => `
              <div class="card row-between">
                <div>
                  <div class="fw-bold">${esc(r.client)} <span class="badge st-en_preparacion">Cada ${daysNames[r.dayOfWeek]}</span></div>
                  <div class="text-xs muted mt-2">${packLabels[r.pack] || r.pack} · ${esc(r.colonia || 'Mérida')} · ${esc(r.payment)}</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline" data-act="del-recur" data-id="${r.id}">Borrar</button>
              </div>
            `).join('');
          return;
        }
        document.getElementById('inputHeavyThreshold').value = state.heavyThreshold || 15;
        const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const cells = [];
        if (state.calSubMode === 'week') {
          const base = new Date(state.activeDate + 'T00:00:00');
          const start = new Date(base); start.setDate(base.getDate() - base.getDay());
          document.getElementById('calMonthTitle').textContent = `Semana del ${formatDateISO(start)}`;
          for (let i = 0; i < 7; i++) {
            const d = new Date(start); d.setDate(start.getDate() + i);
            cells.push(formatDateISO(d));
          }
        } else {
          const y = state.calYear, m = state.calMonth;
          document.getElementById('calMonthTitle').textContent = `${months[m]} ${y}`;
          const firstDow = new Date(y, m, 1).getDay();
          const daysInMonth = new Date(y, m + 1, 0).getDate();
          for (let i = 0; i < firstDow; i++) cells.push(null);
          for (let d = 1; d <= daysInMonth; d++) cells.push(formatDateISO(new Date(y, m, d)));
        }
        const today = todayISO();
        document.getElementById('calCells').innerHTML = cells.map(dStr => {
          if (!dStr) return `<div></div>`;
          const dayObj = state.days[dStr];
          const p = dayObj ? computeDayCombined(dayObj) : null;
          const pieces = p ? p.cups.total : 0;
          const isClosed = !!state.closedDays[dStr];
          const isHeavy = !isClosed && pieces >= (state.heavyThreshold || 15);
          const isSeasonDead = dStr === state.season.deadline;
          const isSeasonDel = dStr === state.season.deliveryDate;
          const cls = [
            'cal-cell',
            dStr === today ? 'today' : '',
            isClosed ? 'closed' : '',
            isHeavy ? 'heavy' : '',
            (isSeasonDead || isSeasonDel) ? 'season-mark' : '',
          ].join(' ');
          return `
            <div class="${cls}" data-act="cal-open" data-date="${dStr}">
              <div class="cal-daynum">
                <span>${Number(dStr.slice(8))}</span>
                <button type="button" class="btn btn-xs btn-outline" style="min-height:22px; padding:1px 5px; font-size:10px;" data-act="cal-toggle-close" data-date="${dStr}" title="Marcar día cerrado">${isClosed ? 'Cerrado' : '×'}</button>
              </div>
              <div style="font-size:10px; line-height:1.25;">
                ${isSeasonDead ? `<div style="color:var(--vino); font-weight:800;">Cierre temp.</div>` : ''}
                ${isSeasonDel ? `<div style="color:var(--ok); font-weight:800;">Entrega temp.</div>` : ''}
                ${pieces > 0 ? `<div style="font-weight:800;">${pieces} pzas · ${money(p.totalRevenue)}</div>` : ''}
                ${isHeavy ? `<div style="color:var(--warn); font-weight:800;">Alta carga</div>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
      // ---- VIEW 4: TEMPORADA ----
      function renderSeason() {
        const s = state.season;
        document.getElementById('sName').value = s.name;
        document.getElementById('sDeadline').value = s.deadline;
        document.getElementById('sDelivery').value = s.deliveryDate;
        document.getElementById('sMaxPieces').value = s.maxPieces;
        document.getElementById('seasonTitleDisplay').textContent = s.name || 'Campaña de temporada';
        document.getElementById('seasonDatesDisplay').textContent = `Cierre de pedidos: ${s.deadline || '—'} · Entrega única: ${s.deliveryDate || '—'} · Horario: por definir`;
        const prod = computeProductionFromOrders(s.orders);
        const maxP = Math.max(1, parseInt(s.maxPieces, 10) || 1);
        const pct = Math.min(100, Math.round((prod.cups.total / maxP) * 100));
        const isClosed = prod.cups.total >= maxP, is80 = !isClosed && pct >= 80;
        document.getElementById('seasonCupoText').textContent = `${prod.cups.total} / ${maxP} piezas ocupadas (${fmtLiters(prod.totalLiters)})`;
        document.getElementById('seasonCupoPct').textContent = pct + '%';
        const bar = document.getElementById('seasonCupoBar');
        bar.style.width = pct + '%'; bar.style.background = isClosed ? '#EF4444' : (is80 ? '#F59E0B' : '#C59B43');
        document.getElementById('season80Alert').classList.toggle('hidden', !is80);
        document.getElementById('seasonClosedAlert').classList.toggle('hidden', !isClosed);
        document.getElementById('sfCombo').value = seasonForm.combo;
        renderOrderFormSteppers('seasonFormFlavors', seasonForm, 'sf');
        updateOrderFormValidation(true);
        document.getElementById('seasonOrdersCount').textContent = `${s.orders.length} pedido(s)`;
        document.getElementById('seasonOrdersList').innerHTML = s.orders.length === 0
          ? `<div class="text-sm muted" style="text-align:center; padding:16px;">Aún no hay pedidos en esta temporada.</div>`
          : s.orders.map(o => renderOrderCard(o, true)).join('');
        document.getElementById('seasonSummaryBox').innerHTML = `
          <div class="row-between"><span>Ingreso temporada:</span><strong style="color:var(--vino); font-size:18px;">${money(prod.totalRevenue)}</strong></div>
          <div class="row-between"><span>Ganancia neta est.:</span><strong style="color:var(--ok);">${money(prod.netProfit)}</strong></div>
          <div class="row-between"><span>Por cobrar:</span><strong>${money(prod.unpaidAmount)}</strong></div>
          <hr style="border:none; border-top:1px solid var(--border); width:100%;" />
          ${DISPLAY_FLAVORS.map(f => `<div class="row-between text-sm"><span>${f.name}</span><strong>${fmtLiters(prod.flavors[f.id].liters)} (${prod.flavors[f.id].labels} etiq.)</strong></div>`).join('')}
          <hr style="border:none; border-top:1px solid var(--border); width:100%;" />
          <div class="row-between text-sm"><span>Vasos 1/4 L · 1/2 L · 1 L:</span><strong>${prod.cups.s250} · ${prod.cups.s500} · ${prod.cups.s1000}</strong></div>
          <div class="row-between text-sm"><span>Tapas compartidas / Pan:</span><strong>${prod.lids} / ${prod.bread}</strong></div>
        `;
      }
      // ---- VIEW 5: HISTORIAL ----
      function gatherRangeStats(daysCount, offsetDays) {
        const endDate = addDaysISO(todayISO(), -offsetDays);
        const startDate = addDaysISO(endDate, -(daysCount - 1));
        let rev = 0, profit = 0, orders = 0, pieces = 0;
        const flavorLiters = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        const sizeCounts = { s250: 0, s500: 0, s1000: 0 };
        let bestDay = { date: '—', rev: 0 };
        const series = [];
        for (let i = 0; i < daysCount; i++) {
          const dStr = addDaysISO(startDate, i);
          const p = state.days[dStr] ? computeDayCombined(state.days[dStr]) : null;
          series.push({ date: dStr, rev: p ? p.totalRevenue : 0, profit: p ? p.netProfit : 0 });
          if (p && p.totalRevenue > 0) {
            rev += p.totalRevenue; profit += p.netProfit;
            orders += p.orderCount || (p.cups.total > 0 ? 1 : 0); pieces += p.cups.total;
            DISPLAY_FLAVORS.forEach(f => { flavorLiters[f.id] += p.flavors[f.id].liters; });
            sizeCounts.s250 += p.cups.s250; sizeCounts.s500 += p.cups.s500; sizeCounts.s1000 += p.cups.s1000;
            if (p.totalRevenue > bestDay.rev) bestDay = { date: dStr, rev: p.totalRevenue };
          }
        }
        let topFlavor = '—', maxFL = 0;
        DISPLAY_FLAVORS.forEach(f => { if (flavorLiters[f.id] > maxFL) { maxFL = flavorLiters[f.id]; topFlavor = f.name; } });
        let topSize = '—', maxSC = 0;
        const sm = { s250: '250 g (1/4 L)', s500: '1/2 kg (1/2 L)', s1000: '1 kg (1 L)' };
        Object.keys(sizeCounts).forEach(k => { if (sizeCounts[k] > maxSC) { maxSC = sizeCounts[k]; topSize = sm[k]; } });
        return { rev, profit, orders, pieces, avgTicket: orders ? rev / orders : 0, topFlavor, topSize, bestDay, series, startDate, endDate };
      }
      function renderHistorial() {
        const isWeek = state.statsRange === 'week';
        document.getElementById('btnRangeWeek').className = isWeek ? 'seg-btn active' : 'seg-btn';
        document.getElementById('btnRangeMonth').className = !isWeek ? 'seg-btn active' : 'seg-btn';
        const cur = gatherRangeStats(isWeek ? 7 : 30, 0);
        const curW = gatherRangeStats(7, 0), prevW = gatherRangeStats(7, 7), curM = gatherRangeStats(30, 0);
        const goal = Math.max(500, Number(state.monthlyGoal) || 10000);
        document.getElementById('inputMonthlyGoal').value = goal;
        const gPct = Math.min(100, Math.round((curM.rev / goal) * 100));
        document.getElementById('monthlyGoalBar').style.width = gPct + '%';
        document.getElementById('goalStatusText').textContent = `${money(curM.rev)} de ${money(goal)} (${gPct}%) en los últimos 30 días.`;
        const cmpEl = document.getElementById('statsComparisonBadge');
        if (prevW.rev > 0) {
          const diffPct = Math.round(((curW.rev - prevW.rev) / prevW.rev) * 100);
          cmpEl.textContent = `Semana vs anterior: ${diffPct >= 0 ? '+' : ''}${diffPct}% (${money(curW.rev)} vs ${money(prevW.rev)})`;
          cmpEl.className = diffPct >= 0 ? 'badge st-entregado' : 'badge st-pendiente';
        } else {
          cmpEl.textContent = `Semana actual: ${money(curW.rev)}`; cmpEl.className = 'badge st-en_preparacion';
        }
        const dir = buildClientDirectory();
        const topClient = dir[0] ? `${dir[0].name} (${money(dir[0].totalSpent)})` : '—';
        document.getElementById('statsKpis').innerHTML = `
          <div class="kpi-stat"><div class="k-lbl">Ingresos / Ganancia</div><div class="k-val" style="color:var(--vino);">${money(cur.rev)}</div><div class="k-sub" style="color:var(--ok);">Ganancia: ${money(cur.profit)}</div></div>
          <div class="kpi-stat"><div class="k-lbl">Ticket promedio</div><div class="k-val">${money(cur.avgTicket)}</div><div class="k-sub">${cur.orders} pedidos · ${cur.pieces} piezas</div></div>
          <div class="kpi-stat"><div class="k-lbl">Top sabor / tamaño</div><div class="k-val" style="font-size:15px;">${cur.topFlavor}</div><div class="k-sub">${cur.topSize} · Mejor día: ${cur.bestDay.date}</div></div>
          <div class="kpi-stat"><div class="k-lbl">Clientes</div><div class="k-val" style="font-size:15px;">${dir.filter(c => c.orderCount > 1).length} repiten · ${dir.filter(c => c.orderCount === 1).length} nuevos</div><div class="k-sub">Top: ${esc(topClient)}</div></div>
        `;
        document.getElementById('chartRangeLabel').textContent = `${cur.startDate} a ${cur.endDate}`;
        const chartSeries = isWeek ? cur.series : cur.series.slice(-14);
        const maxVal = Math.max(200, ...chartSeries.map(d => d.rev));
        const barW = isWeek ? 52 : 26, gap = isWeek ? 16 : 10;
        const svgW = Math.max(320, chartSeries.length * (barW + gap) + 20), svgH = 185, chartH = 128;
        const bars = chartSeries.map((d, i) => {
          const hRev = Math.round((d.rev / maxVal) * chartH), hProf = Math.round((Math.max(0, d.profit) / maxVal) * chartH);
          const x = 14 + i * (barW + gap), yRev = 24 + (chartH - hRev), yProf = 24 + (chartH - hProf);
          return `<g><rect x="${x}" y="${yRev}" width="${barW}" height="${Math.max(3, hRev)}" rx="6" fill="${d.rev > 0 ? '#6B1D2F' : '#D6CCC2'}" />${d.profit > 0 ? `<rect x="${x + 4}" y="${yProf}" width="${Math.max(4, barW - 8)}" height="${Math.max(2, hProf)}" rx="4" fill="#C59B43" opacity="0.88" />` : ''}${d.rev > 0 ? `<text x="${x + barW / 2}" y="${yRev - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${money(d.rev)}</text>` : ''}<text x="${x + barW / 2}" y="${svgH - 8}" text-anchor="middle" font-size="10" fill="var(--muted)">${d.date.slice(5)}</text></g>`;
        }).join('');
        document.getElementById('revenueChartWrap').innerHTML = `<svg viewBox="0 0 ${svgW} ${svgH}" width="100%" style="max-height:205px; min-width:${Math.min(svgW, 420)}px; display:block;">${bars}</svg>`;
        const keys = Object.keys(state.days).sort().reverse();
        document.getElementById('savedDaysBody').innerHTML = keys.map(dk => {
          const p = computeDayCombined(state.days[dk]);
          return `<tr><td><strong>${dk}</strong></td><td>${state.days[dk].orders.length}</td><td>${p.cups.total}</td><td>${fmtLiters(p.totalLiters)}</td><td><strong>${money(p.totalRevenue)}</strong></td><td style="color:var(--ok); font-weight:700;">${money(p.netProfit)}</td><td><div style="display:flex; gap:6px;"><button type="button" class="btn btn-xs btn-outline" data-act="open-day" data-date="${dk}">Abrir</button><button type="button" class="btn btn-xs btn-outline" data-act="del-day" data-date="${dk}">Borrar</button></div></td></tr>`;
        }).join('');
      }
      // ---- VIEW 6: INVENTARIO ----
      function renderInventory() {
        document.getElementById('invPhilaPerL').value = state.inventory.philaPerLiter;
        document.getElementById('invLalaPerL').value = state.inventory.lalaPerLiter;
        const lowItems = [];
        document.getElementById('inventoryList').innerHTML = INVENTORY_ITEMS.map(it => {
          const r = state.inventory.items[it.id], isLow = r.stock <= r.min;
          if (isLow) lowItems.push({ ...it, stock: r.stock, min: r.min, need: Math.max(1, Math.ceil(r.min * 2 - r.stock)) });
          return `
            <div class="row-between card-tight" style="background:${isLow ? 'var(--danger-bg)' : 'var(--surface-2)'}; border:1px solid ${isLow ? 'var(--danger)' : 'var(--border)'}; border-radius:12px;">
              <div style="min-width:170px; flex:1;"><div class="fw-bold text-sm">${it.name} ${isLow ? '<span class="badge pill-alert">Bajo</span>' : ''}</div><div class="text-xs muted">Unidad: ${it.unit}</div></div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                <label class="text-xs">Stock: <input type="number" step="0.5" min="0" value="${r.stock}" data-act="inv-stock" data-id="${it.id}" class="input" style="width:74px; min-height:36px; padding:4px 8px; display:inline-block;" /></label>
                <label class="text-xs">Mín: <input type="number" step="0.5" min="0" value="${r.min}" data-act="inv-min" data-id="${it.id}" class="input" style="width:66px; min-height:36px; padding:4px 8px; display:inline-block;" /></label>
                <button type="button" class="btn btn-sm btn-primary" data-act="inv-add" data-id="${it.id}" data-amt="10">+10</button>
              </div>
            </div>
          `;
        }).join('');
        Object.entries(state.ingredientStock || {}).forEach(([id, it]) => {
          if (it.stock <= it.min) {
            const need = Math.max(it.packSize || 100, Math.ceil((it.min * 1.5) - it.stock));
            lowItems.push({ name: it.name, stock: it.stock, min: it.min, unit: it.unit, need });
          }
        });
        document.getElementById('shoppingListCard').classList.toggle('hidden', lowItems.length === 0);
        document.getElementById('shoppingListItems').innerHTML = lowItems.map(li => `<div class="row-between text-sm"><span>• <strong>${esc(li.name)}</strong> (tienes ${li.stock} ${esc(li.unit)}, mín. ${li.min})</span><span class="badge st-pendiente">Comprar ~${li.need} ${esc(li.unit)}</span></div>`).join('');
      }
      // ---- VIEW 7: COSTOS, SIMULADOR Y PROMOCIONES ----
      function renderCosts() {
        document.getElementById('costSubUnit').className = state.costSubMode === 'unit' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('costSubSim').className = state.costSubMode === 'sim' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('costSubPromos').className = state.costSubMode === 'promos' ? 'seg-btn active' : 'seg-btn';
        document.getElementById('panelCostUnit').classList.toggle('hidden', state.costSubMode !== 'unit');
        document.getElementById('panelCostSim').classList.toggle('hidden', state.costSubMode !== 'sim');
        document.getElementById('panelCostPromos').classList.toggle('hidden', state.costSubMode !== 'promos');
        if (state.costSubMode === 'unit') {
          const dayP = currentHoyProduction(), weekP = gatherRangeStats(7, 0), monthP = gatherRangeStats(30, 0);
          document.getElementById('profitSummaryCards').innerHTML = `
            <div class="kpi-stat"><div class="k-lbl">Ganancia neta hoy</div><div class="k-val" style="color:var(--ok);">${money(dayP.netProfit)}</div><div class="k-sub">Ingreso ${money(dayP.totalRevenue)} − Costo ${money(dayP.totalCost)}</div></div>
            <div class="kpi-stat"><div class="k-lbl">Ganancia neta semana</div><div class="k-val" style="color:var(--ok);">${money(weekP.profit)}</div><div class="k-sub">7 días (${money(weekP.rev)})</div></div>
            <div class="kpi-stat"><div class="k-lbl">Ganancia neta mes</div><div class="k-val" style="color:var(--ok);">${money(monthP.profit)}</div><div class="k-sub">30 días (${money(monthP.rev)})</div></div>
          `;
          const c = state.costs;
          const unitFields = [{ k: 'cup250', l: 'Vaso 1/4 L ($)' }, { k: 'cup500', l: 'Vaso 1/2 L ($)' }, { k: 'cup1000', l: 'Vaso 1 L ($)' }, { k: 'lid', l: 'Tapa ($)' }, { k: 'label', l: 'Etiqueta 6 cm ($)' }, { k: 'bread', l: 'Pan tostado ($)' }];
          document.getElementById('costsInputsGrid').innerHTML = unitFields.map(u => `<div class="field"><label>${u.l}</label><input type="number" step="0.5" min="0" value="${c[u.k]}" data-act="cost-unit" data-k="${u.k}" class="input" /></div>`).join('');
          document.getElementById('flavorCostsGrid').innerHTML = DISPLAY_FLAVORS.map(f => `<div class="field"><label>${f.name} ($/litro)</label><input type="number" step="1" min="0" value="${c.flavorPerLiter[f.id]}" data-act="cost-flavor" data-f="${f.id}" class="input" /></div>`).join('');
          document.getElementById('marginsTableBody').innerHTML = DISPLAY_FLAVORS.map(f => {
            const c250 = unitCost(f.id, 's250'), c500 = unitCost(f.id, 's500'), c1000 = unitCost(f.id, 's1000');
            const avgM = Math.round((((50 - c250) / 50) + ((100 - c500) / 100) + ((200 - c1000) / 200)) * 100 / 3);
            return `<tr><td><strong>${f.name}</strong></td><td>${moneyDec(c250)} <div class="text-xs" style="color:var(--ok);">+${moneyDec(50 - c250)}</div></td><td>${moneyDec(c500)} <div class="text-xs" style="color:var(--ok);">+${moneyDec(100 - c500)}</div></td><td>${moneyDec(c1000)} <div class="text-xs" style="color:var(--ok);">+${moneyDec(200 - c1000)}</div></td><td><span class="badge st-entregado">${avgM}%</span></td></tr>`;
          }).join('');
        } else if (state.costSubMode === 'sim') {
          renderSimulator();
        } else {
          document.getElementById('promosList').innerHTML = state.promos.length === 0
            ? `<div class="card text-sm muted">Aún no hay promociones creadas.</div>`
            : state.promos.map(pr => `
              <div class="card row-between">
                <div>
                  <div class="fw-bold">${esc(pr.name)} <span class="badge ${pr.active ? 'st-entregado' : 'st-pagado'}">${pr.active ? 'Activa' : 'Pausada'}</span></div>
                  <div class="text-xs muted mt-2">Vigencia: ${esc(pr.start || '—')} a ${esc(pr.end || '—')}</div>
                </div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-sm btn-outline" data-act="toggle-promo" data-id="${pr.id}">${pr.active ? 'Pausar' : 'Activar'}</button>
                  <button type="button" class="btn btn-sm btn-outline" data-act="del-promo" data-id="${pr.id}">Borrar</button>
                </div>
              </div>
            `).join('');
        }
      }
      function renderSimulator() {
        const p250 = Number(document.getElementById('simP250').value) || 50;
        const ingL = Number(document.getElementById('simIng').value) || 97;
        const vol = Number(document.getElementById('simVol').value) || 160;
        const fixed = Number(state.fixedExpenses) || 0;
        document.getElementById('simFixed').value = fixed;
        document.getElementById('simP250Val').textContent = money(p250);
        document.getElementById('simIngVal').textContent = money(ingL);
        document.getElementById('simVolVal').textContent = vol + ' pzas';
        const c = state.costs;
        const unitC = c.cup250 + c.lid + c.label + c.bread + ingL * 0.25;
        const unitGain = p250 - unitC;
        const monthlyNet = unitGain * vol - fixed;
        const breakEvenPzas = unitGain > 0 ? Math.ceil(fixed / unitGain) : 0;
        document.getElementById('simResultCards').innerHTML = `
          <div class="kpi-stat"><div class="k-lbl">Ganancia por pieza (250g)</div><div class="k-val" style="color:${unitGain > 0 ? 'var(--ok)' : 'var(--danger)'};">${moneyDec(unitGain)}</div><div class="k-sub">Costo unitario: ${moneyDec(unitC)}</div></div>
          <div class="kpi-stat"><div class="k-lbl">Utilidad mensual neta</div><div class="k-val" style="color:${monthlyNet >= 0 ? 'var(--ok)' : 'var(--danger)'};">${money(monthlyNet)}</div><div class="k-sub">Con ${vol} pzas/mes menos fijos</div></div>
          <div class="kpi-stat"><div class="k-lbl">Punto de equilibrio</div><div class="k-val" style="color:var(--vino);">${breakEvenPzas} pzas</div><div class="k-sub">Equivale a ${(breakEvenPzas / 4).toFixed(1)} kilos/mes</div></div>
        `;
        document.getElementById('simBreakevenBox').textContent = unitGain > 0
          ? `Con un precio de ${money(p250)} por 250 g necesitas vender ${breakEvenPzas} piezas al mes (${Math.ceil(breakEvenPzas / 4)} kilos) para cubrir tus gastos fijos de ${money(fixed)}.`
          : 'Con estos valores el costo supera el precio de venta; sube el precio o reduce el costo por litro.';
      }
      // ---- VIEW 8: CLIENTES ----
      function renderClients() {
        const q = (document.getElementById('clientSearch').value || '').trim().toLowerCase();
        let list = buildClientDirectory();
        if (state.filterInactiveClients) list = list.filter(c => c.inactive);
        if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || (c.colonia || '').toLowerCase().includes(q) || (c.phone || '').includes(q));
        document.getElementById('btnFilterInactive').className = state.filterInactiveClients ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-outline';
        const el = document.getElementById('clientsList');
        if (list.length === 0) { el.innerHTML = `<div class="card text-sm muted">No se encontraron clientes con ese filtro.</div>`; return; }
        el.innerHTML = list.map(c => {
          const hasPhone = String(c.phone || '').replace(/\D/g, '').length >= 7;
          const msg = `Que tal ${c.name}, buenas tardes 😃 Le saludamos de Dips de Doña Conchy. Esta semana tenemos dips frescos (${c.favorite} y los demás sabores) con envío gratis en Mérida desde 3 piezas 😁 Para servirle.`;
          return `
            <div class="card stack-sm" style="${c.inactive ? 'border-color:var(--warn);' : ''}">
              <div class="row-between">
                <div><div class="fw-bold">${esc(c.name)}</div><div class="text-xs muted">${esc(c.colonia || c.zone)} · ${esc(c.phone || 'Sin número')}</div></div>
                ${c.inactive ? `<span class="badge st-pendiente">${c.daysAgo} días sin pedir</span>` : `<span class="badge st-entregado">Activo</span>`}
              </div>
              <div class="row-between text-xs" style="background:var(--surface-2); padding:8px 10px; border-radius:10px;">
                <span>Pedidos: <strong>${c.orderCount}</strong></span>
                <span>Total: <strong style="color:var(--vino);">${money(c.totalSpent)}</strong></span>
                <span>Favorito: <strong>${esc(c.favorite)}</strong></span>
              </div>
              <div>${c.history.slice(0, 3).map(h => `<div class="text-xs muted">• ${esc(h.date)}: ${esc(h.items)} (${money(h.total)})</div>`).join('')}</div>
              <div class="field"><label>Nota libre</label><input type="text" class="input" style="min-height:36px; font-size:12px;" placeholder="Preferencias del cliente..." value="${esc(c.note)}" data-act="client-note" data-key="${esc(c.key)}" /></div>
              ${hasPhone ? `<div style="text-align:right;"><a href="${waLink(c.phone, msg)}" target="_blank" rel="noopener" class="btn btn-sm btn-wa">${c.inactive ? 'Reactivar por WhatsApp' : 'Escribir por WhatsApp'}</a></div>` : ''}
            </div>
          `;
        }).join('');
      }
      // ---- 4. PRINTABLE 6 CM LABELS & 9. SHAREABLE PNG + MONTHLY PDF ----
      function openLabelsModal() {
        const p = currentHoyProduction();
        document.getElementById('labelQtyInputs').innerHTML = DISPLAY_FLAVORS.map(f => `
          <div class="field"><label>${f.name}</label><input type="number" min="0" max="200" value="${p.flavors[f.id].labels}" data-lblf="${f.id}" class="input" style="min-height:38px;" /></div>
        `).join('');
        updateLabelsPreview();
        document.getElementById('labelsModal').classList.remove('hidden');
      }
      function buildLabelsMarkup() {
        const dateFmt = state.activeDate.split('-').reverse().join('/');
        let html = '<div class="labels-sheet">', total = 0;
        DISPLAY_FLAVORS.forEach(f => {
          const inp = document.querySelector(`input[data-lblf="${f.id}"]`);
          const qty = Math.max(0, parseInt(inp ? inp.value : 0, 10) || 0);
          total += qty;
          for (let i = 0; i < qty; i++) {
            html += `<div class="label-circle"><div class="label-brand">Dips de Doña Conchy</div><div class="label-flavor">${f.name}</div><div class="label-sub">Elaborado: ${dateFmt}</div><div class="label-sub">Mantener refrigerado</div><div class="label-meta">Chenkú, Mérida · __DISPLAY__</div></div>`;
          }
        });
        html += '</div>';
        return { html, total };
      }
      function updateLabelsPreview() {
        const { html, total } = buildLabelsMarkup();
        document.getElementById('labelsTotalPreview').textContent = `${total} etiqueta(s) de 6 cm`;
        document.getElementById('labelsPreviewWrap').innerHTML = total ? html : '<div class="text-xs muted">Ajusta las cantidades arriba para generar etiquetas.</div>';
      }
      function drawShareableReport(prod, title, subtitle) {
        const canvas = document.getElementById('shareCanvas');
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FAF7F2'; ctx.fillRect(0, 0, 800, 920);
        // Header band
        ctx.fillStyle = '#521523'; ctx.fillRect(0, 0, 800, 180);
        ctx.fillStyle = '#C59B43'; ctx.fillRect(0, 174, 800, 8);
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 38px sans-serif'; ctx.fillText('Dips de Doña Conchy', 48, 86);
        ctx.fillStyle = '#F3E2B8'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(title, 48, 128);
        ctx.font = '18px sans-serif'; ctx.fillText(subtitle, 48, 156);
        // Big Revenue Box
        ctx.fillStyle = '#1B1719'; ctx.fillRect(48, 215, 704, 150);
        ctx.fillStyle = '#F3E2B8'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('INGRESO TOTAL', 78, 258);
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 54px sans-serif'; ctx.fillText(money(prod.totalRevenue) + ' MXN', 78, 322);
        ctx.fillStyle = '#4ADE80'; ctx.font = 'bold 20px sans-serif';
        ctx.fillText(`Pedidos: ${prod.orderCount}   ·   Piezas: ${prod.cups.total}   ·   Litros: ${fmtLiters(prod.totalLiters)}`, 78, 350);
        // Flavor breakdown bars
        ctx.fillStyle = '#6B1D2F'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('PRODUCCIÓN POR SABOR', 48, 422);
        let topF = '—', maxL = 0;
        DISPLAY_FLAVORS.forEach(f => { if (prod.flavors[f.id].liters > maxL) { maxL = prod.flavors[f.id].liters; topF = f.name; } });
        const denom = Math.max(0.25, maxL);
        DISPLAY_FLAVORS.forEach((f, idx) => {
          const y = 460 + idx * 82;
          const fo = prod.flavors[f.id];
          ctx.fillStyle = '#1B1819'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(f.name, 48, y);
          ctx.fillStyle = '#6B1D2F'; ctx.textAlign = 'right';
          ctx.fillText(`${fo.labels} pzas (${fmtLiters(fo.liters)})`, 752, y);
          ctx.textAlign = 'left';
          ctx.fillStyle = '#E6DDD0'; ctx.fillRect(48, y + 14, 704, 22);
          ctx.fillStyle = f.color; ctx.fillRect(48, y + 14, Math.max(8, Math.round((fo.liters / denom) * 704)), 22);
        });
        // Footer highlight
        ctx.fillStyle = '#FBF4E2'; ctx.fillRect(48, 795, 704, 78);
        ctx.strokeStyle = '#C59B43'; ctx.lineWidth = 2; ctx.strokeRect(48, 795, 704, 78);
        ctx.fillStyle = '#4E1321'; ctx.font = 'bold 22px sans-serif';
        ctx.fillText(`Mejor sabor: ${topF}   ·   Chenkú, Mérida · WA __DISPLAY__`, 74, 842);
        document.getElementById('shareImgModal').classList.remove('hidden');
      }
      function printCustomMarkup(html) {
        if (window.DipsAndroid) return window.DipsAndroid.printPage('<meta charset="utf-8"><style>' + Array.from(document.styleSheets).flatMap(s => Array.from(s.cssRules, r=>r.cssText)).join(' ') + '</style><body class="print-custom"><div id="printOnlyArea">'+html+'</div></body>');
        const area = document.getElementById('printOnlyArea');
        area.innerHTML = html;
        document.body.classList.add('print-custom');
        window.print();
        setTimeout(() => { document.body.classList.remove('print-custom'); area.innerHTML = ''; }, 500);
      }
      // ---- EXPORT & SUMMARIES ----
      function buildProdText(p, title) {
        const phila = (p.totalLiters * (Number(state.inventory.philaPerLiter) || 0)).toFixed(1);
        const lala = (p.totalLiters * (Number(state.inventory.lalaPerLiter) || 0)).toFixed(2);
        return [`${title}`, ``, `LITROS POR SABOR (Total: ${fmtLiters(p.totalLiters)})`, ...DISPLAY_FLAVORS.map(f => `• ${f.name}: ${fmtLiters(p.flavors[f.id].liters)}`), `Ingredientes est.: ${phila} barras Philadelphia · ${lala} L crema Lala`, ``, `VASOS JAGUAR Y TAPAS`, `• 1/4 L: ${p.cups.s250} | 1/2 L: ${p.cups.s500} | 1 L: ${p.cups.s1000}`, `• Tapas: ${p.lids} | Pan tostado: ${p.bread}`, `• Etiquetas 6 cm: ${DISPLAY_FLAVORS.map(f => `${f.name} ${p.flavors[f.id].labels}`).join(', ')}`, `INGRESO: ${money(p.totalRevenue)} MXN`].join('\n');
      }
      function buildDaySummaryText() {
        const p = currentHoyProduction();
        return [`RESUMEN DEL DÍA — DIPS DE DOÑA CONCHY (${state.activeDate})`, `Pedidos: ${p.orderCount} | Piezas: ${p.cups.total} (${fmtLiters(p.totalLiters)})`, ...DISPLAY_FLAVORS.map(f => `• ${f.name}: ${p.flavors[f.id].labels} pzas (${fmtLiters(p.flavors[f.id].liters)})`), `Ingreso total: ${money(p.totalRevenue)}${p.totalDiscount ? ` (Desc. promos: -${money(p.totalDiscount)})` : ''}`, `Efectivo: ${money(p.cashPaid)} | Transferencia: ${money(p.transferPaid)} | Por cobrar: ${money(p.unpaidAmount)}`, `De mi familia para tu familia 😁`].join('\n');
      }
      function exportCSV() {
        const rows = [['Tipo', 'Fecha', 'Cliente', 'WhatsApp', 'Colonia', 'Direccion', 'Hora', 'Zona', 'Pago', 'Anticipo', 'Estado', 'KiloCombinado', 'Ajo_250', 'Ajo_500', 'Ajo_1kg', 'Xcatik_250', 'Xcatik_500', 'Xcatik_1kg', 'Chipotle_250', 'Chipotle_500', 'Chipotle_1kg', 'Queso_250', 'Queso_500', 'Queso_1kg', 'Total_MXN']];
        const pushOrd = (type, dStr, o) => {
          const m = o.matrix || emptyMatrix();
          rows.push([type, dStr, o.client, o.phone, o.colonia, o.address, o.time, o.zone, o.payment, o.deposit || 0, o.status, o.combo || 0, m.ajo.s250, m.ajo.s500, m.ajo.s1000, m.xcatik.s250, m.xcatik.s500, m.xcatik.s1000, m.chipotle.s250, m.chipotle.s500, m.chipotle.s1000, m.queso.s250, m.queso.s500, m.queso.s1000, orderMetrics(o).rev]);
        };
        Object.keys(state.days).sort().forEach(dk => (state.days[dk].orders || []).forEach(o => pushOrd('Diario', dk, o)));
        (state.season.orders || []).forEach(o => pushOrd('Temporada: ' + state.season.name, state.season.deliveryDate || o.date, o));
        downloadFile('\uFEFF' + rows.map(r => r.map(v => `"${String(v == null ? '' : v).replace(/^(?=\s*[=+@-])/,"'").replace(/"/g, '""')}"`).join(',')).join('\n'), `dips_dona_conchy_${todayISO()}.csv`, 'text/csv;charset=utf-8;');
        if (!window.DipsAndroid) toast('Descarga CSV solicitada');
      }
      function downloadFile(content, filename, mime) {
        if (window.DipsAndroid) { window.DipsAndroid.save(filename,content); return; }
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      // ---- MASTER SWITCHER ----
      const VIEW_GROUPS = {
        hoy: 'hoy',
        ruta: 'agenda', calendario: 'agenda', temporada: 'agenda',
        inventario: 'inventario',
        costos: 'finanzas', historial: 'finanzas',
        clientes: 'clientes', catalogo: 'clientes'
      };
      function switchView(viewId) {
        if(viewId==='ruta' && state.activeRole==='produccion')viewId='calendario';
        if(!permitted().includes(viewId)) viewId=permitted()[0];
        state.activeView = viewId;
        window.scrollTo(0,0);
        const grp = VIEW_GROUPS[viewId] || 'hoy';
        document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
        const t = document.getElementById('view-' + viewId);
        if (t) t.classList.remove('hidden');
        document.querySelectorAll('#mainNav .nav-tab').forEach(b => b.classList.toggle('active', b.dataset.group === grp));
        document.querySelectorAll('#mobileBottomNav .mb-tab').forEach(b => b.classList.toggle('active', b.dataset.group === grp));
        const subBar = document.getElementById('subNavBar');
        if (subBar) {
          const hasSub = (grp === 'agenda' || grp === 'finanzas' || grp === 'clientes');
          subBar.classList.toggle('hidden', !hasSub);
          subBar.querySelectorAll('.sub-nav-btn').forEach(btn => {
            const matchGrp = btn.dataset.subgroup === grp && permitted().includes(btn.dataset.subview);
            btn.classList.toggle('hidden', !matchGrp);
            btn.classList.toggle('active', btn.dataset.subview === viewId);
          });
        }
        renderCurrentView();
        if (typeof enhanceMobileTables === 'function') enhanceMobileTables();
        saveState(true);
      }
      function renderCurrentView() {
        applyTheme();
        renderNavBadges();
        document.getElementById('activeDate').value = state.activeDate;
        const isQuick = state.hoySubMode === 'quick';
        document.getElementById('subTabQuick').classList.toggle('active', isQuick);
        document.getElementById('subTabOrders').classList.toggle('active', !isQuick);
        document.getElementById('panelQuick').classList.toggle('hidden', !isQuick);
        document.getElementById('panelOrders').classList.toggle('hidden', isQuick);
        document.getElementById('deliveryFieldsWrap').classList.toggle('hidden', !state.deliveryFieldsOpen);
        document.getElementById('importerWrap').classList.toggle('hidden', !state.importerOpen);
        if (state.activeView === 'hoy') {
          renderHoyAlerts(); renderQuickPanel();
          document.getElementById('fCombo').value = orderForm.combo;
          renderOrderFormSteppers('orderFormFlavors', orderForm, 'of');
          updateOrderFormValidation(false); renderOrdersList(); renderHoySummary();
        } else if (state.activeView === 'ruta') { renderRoute(); renderRouteGasAndZones(); }
        else if (state.activeView === 'calendario') renderCalendar();
        else if (state.activeView === 'temporada') { renderSeason(); renderSeasonForecast(); }
        else if (state.activeView === 'historial') renderHistorialHub();
        else if (state.activeView === 'inventario') renderInventoryHub();
        else if (state.activeView === 'costos') renderCostsHub();
        else if (state.activeView === 'clientes') renderClientsHub();
        else if (state.activeView === 'catalogo') renderCatalogView();
      }
      // ---- AUTOCOMPLETE ----
      function bindAutocomplete(inputId, dropId, mode) {
        const inp = document.getElementById(inputId), drop = document.getElementById(dropId);
        inp.addEventListener('input', () => {
          const q = inp.value.trim().toLowerCase();
          if (mode === 'name') updateOrderFormValidation(false);
          if (q.length < 1) { drop.classList.add('hidden'); return; }
          const matches = buildClientDirectory().filter(c => mode === 'name' ? c.name.toLowerCase().includes(q) : String(c.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, ''))).slice(0, 5);
          if (matches.length === 0) { drop.classList.add('hidden'); return; }
          drop.innerHTML = matches.map(c => `<div class="ac-item" data-key="${esc(c.key)}"><strong>${esc(c.name)}</strong> <span class="text-xs muted">· ${esc(c.phone || '')} · ${esc(c.colonia || c.zone)}</span></div>`).join('');
          drop.classList.remove('hidden');
        });
        drop.addEventListener('click', (e) => {
          const item = e.target.closest('.ac-item');
          if (!item) return;
          const found = buildClientDirectory().find(c => c.key === item.dataset.key);
          if (found) {
            document.getElementById('fClient').value = found.name;
            document.getElementById('fPhone').value = found.phone || '';
            document.getElementById('fColonia').value = found.colonia || '';
            document.getElementById('fAddress').value = found.address || '';
            document.getElementById('fZone').value = found.zone || 'Mérida (envío)';
            document.getElementById('fPayment').value = found.payment || '';
            updateOrderFormValidation(false); toast('Cliente autocompletado');
          }
          drop.classList.add('hidden');
        });
      }
      bindAutocomplete('fClient', 'acDropdownName', 'name');
      bindAutocomplete('fPhone', 'acDropdownPhone', 'phone');
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.ac-wrap')) {
          document.getElementById('acDropdownName').classList.add('hidden');
          document.getElementById('acDropdownPhone').classList.add('hidden');
        }
      });
      // ---- EVENT LISTENERS ----
      document.getElementById('mainNav').addEventListener('click', (e) => { const b = e.target.closest('.nav-tab'); if (b) switchView(b.dataset.view); });
      document.getElementById('btnUndo').addEventListener('click', doUndo);
      document.getElementById('btnThemeToggle').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; applyTheme(); saveState(); });
      document.getElementById('subTabQuick').addEventListener('click', () => { state.hoySubMode = 'quick'; renderCurrentView(); saveState(); });
      document.getElementById('subTabOrders').addEventListener('click', () => { state.hoySubMode = 'orders'; renderCurrentView(); saveState(); });
      document.getElementById('activeDate').addEventListener('change', (e) => { state.activeDate = e.target.value || todayISO(); generateRecurringForDate(state.activeDate, true); renderCurrentView(); saveState(); });
      document.getElementById('btnToggleDeliveryFields').addEventListener('click', () => { state.deliveryFieldsOpen = !state.deliveryFieldsOpen; document.getElementById('deliveryFieldsWrap').classList.toggle('hidden', !state.deliveryFieldsOpen); saveState(); });
      document.getElementById('btnToggleImporter').addEventListener('click', () => { state.importerOpen = !state.importerOpen; document.getElementById('importerWrap').classList.toggle('hidden', !state.importerOpen); saveState(); });
      // WhatsApp Parser Events
      document.getElementById('btnTrySampleWa').addEventListener('click', () => {
        document.getElementById('txtWaImport').value = 'Me podría vender una de cada una por favor, viene x ampliación Tixcacal Opichén?';
        document.getElementById('btnParseWa').click();
      });
      document.getElementById('btnParseWa').addEventListener('click', () => {
        const raw = document.getElementById('txtWaImport').value.trim();
        if (!raw) { toast('Pega primero un mensaje de WhatsApp.'); return; }
        parsedDraft = parseWhatsAppOrderText(raw);
        const m = orderMetrics({ zone: parsedDraft.zone, combo: parsedDraft.combo, matrix: parsedDraft.matrix, date: state.activeDate });
        const prev = document.getElementById('waParsePreview');
        if (m.cups === 0) {
          prev.classList.remove('hidden');
          prev.innerHTML = `<div class="text-xs fw-bold" style="color:var(--warn);">No se detectaron sabores claros. Puedes ajustarlos manualmente abajo.</div>`;
          return;
        }
        prev.classList.remove('hidden');
        prev.innerHTML = `
          <div class="text-xs fw-bold" style="color:var(--ok);">Detectado (${money(m.rev)}): ${esc(describeOrderItems(parsedDraft))}</div>
          <div class="text-xs muted">Colonia: <strong>${esc(parsedDraft.colonia || 'Sin detectar')}</strong> · Zona: <strong>${esc(parsedDraft.zone)}</strong>${parsedDraft.time ? ' · Hora: ' + parsedDraft.time : ''}</div>
          <button type="button" class="btn btn-sm btn-ok" id="btnApplyParsedWa">Confirmar y prellenar pedido</button>
        `;
      });
      document.getElementById('waParsePreview').addEventListener('click', (e) => {
        if (!e.target.closest('#btnApplyParsedWa') || !parsedDraft) return;
        orderForm = { combo: parsedDraft.combo, matrix: JSON.parse(JSON.stringify(parsedDraft.matrix)) };
        document.getElementById('fCombo').value = orderForm.combo;
        if (parsedDraft.colonia) document.getElementById('fColonia').value = parsedDraft.colonia;
        document.getElementById('fZone').value = parsedDraft.zone;
        if (parsedDraft.time) document.getElementById('fTime').value = parsedDraft.time;
        renderOrderFormSteppers('orderFormFlavors', orderForm, 'of');
        updateOrderFormValidation(false);
        document.getElementById('waParsePreview').classList.add('hidden');
        const drw = document.getElementById('newOrderDrawer');
        if (drw) drw.classList.remove('hidden');
        btnToggleNewOrder.textContent="Cerrar formulario"; state.importerOpen=false; document.getElementById("importerWrap").classList.add("hidden"); drw.scrollIntoView({block:"start"});
        document.getElementById('fClient').focus();
        toast('Pedido prellenado; solo agrega el nombre y guarda');
      });
      // Quick Count
      document.getElementById('btnQuickComboMinus').addEventListener('click', () => { pushUndo(); const d = getDay(state.activeDate); d.quickCombo = Math.max(0, (d.quickCombo || 0) - 1); renderCurrentView(); saveState(); });
      document.getElementById('btnQuickComboPlus').addEventListener('click', () => { pushUndo(); const d = getDay(state.activeDate); d.quickCombo = Math.min(999, (d.quickCombo || 0) + 1); renderCurrentView(); saveState(); });
      document.getElementById('inputQuickCombo').addEventListener('input', (e) => { const d = getDay(state.activeDate); d.quickCombo = Math.max(0, parseInt(e.target.value, 10) || 0); renderHoySummary(); renderDailyPulseBar(); saveState(); });
      document.getElementById('quickMatrix').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-act="qstep"]'); if (!b) return;
        pushUndo(); const d = getDay(state.activeDate);
        d.quickMatrix[b.dataset.f][b.dataset.s] = Math.max(0, Math.min(999, (parseInt(d.quickMatrix[b.dataset.f][b.dataset.s], 10) || 0) + parseInt(b.dataset.d, 10)));
        renderQuickPanel(); renderHoySummary(); renderDailyPulseBar(); saveState();
      });
      document.getElementById('quickMatrix').addEventListener('input', (e) => {
        const i = e.target.closest('input[data-act="qinp"]'); if (!i) return;
        getDay(state.activeDate).quickMatrix[i.dataset.f][i.dataset.s] = Math.max(0, parseInt(i.value, 10) || 0);
        renderHoySummary(); renderDailyPulseBar(); saveState();
      });
      document.getElementById('btnDeductQuickInv').addEventListener('click', () => {
        const p = computeProductionFromQuick(getDay(state.activeDate));
        if (p.cups.total <= 0) { toast('Agrega piezas primero.'); return; }
        askConfirm('Descontar producción', `Se descontarán ${p.cups.total} vasos, tapas, etiquetas, ${p.bread} pan tostado e ingredientes para ${fmtLiters(p.totalLiters)}.`, () => {
          pushUndo(); const d=getDay(state.activeDate);
          if(d.quickStock) returnStock(d.quickStock);
          d.quickStock={combo:d.quickCombo,matrix:JSON.parse(JSON.stringify(d.quickMatrix))}; takeStock(d.quickStock); renderNavBadges(); saveState(); toast('Inventario descontado');
        });
      });
      // Order Form
      document.getElementById('btnFormComboMinus').addEventListener('click', () => { orderForm.combo = Math.max(0, orderForm.combo - 1); document.getElementById('fCombo').value = orderForm.combo; updateOrderFormValidation(false); });
      document.getElementById('btnFormComboPlus').addEventListener('click', () => { orderForm.combo = Math.min(99, orderForm.combo + 1); document.getElementById('fCombo').value = orderForm.combo; updateOrderFormValidation(false); });
      document.getElementById('fCombo').addEventListener('input', (e) => { orderForm.combo = Math.max(0, parseInt(e.target.value, 10) || 0); updateOrderFormValidation(false); });
      document.getElementById('fZone').addEventListener('change', () => updateOrderFormValidation(false));
      document.getElementById('orderFormFlavors').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-act="of-step"]'); if (!b) return;
        orderForm.matrix[b.dataset.f][b.dataset.s] = Math.max(0, Math.min(99, (orderForm.matrix[b.dataset.f][b.dataset.s] || 0) + parseInt(b.dataset.d, 10)));
        renderOrderFormSteppers('orderFormFlavors', orderForm, 'of'); updateOrderFormValidation(false);
      });
      function resetOrderFormUI() {
        ['fClient', 'fPhone', 'fColonia', 'fAddress', 'fTime', 'fPayLink', 'fClientRFC'].forEach(id => { document.getElementById(id).value = ''; });
        document.getElementById('fZone').selectedIndex = 0;
        document.getElementById('fInvoiceable').selectedIndex = 0;
        document.getElementById('fDeposit').value = '0';
        orderForm = { combo: 0, matrix: emptyMatrix() };
        document.getElementById('fCombo').value = 0;
        renderOrderFormSteppers('orderFormFlavors', orderForm, 'of'); updateOrderFormValidation(false);
      }
      document.getElementById('btnResetOrderForm').addEventListener('click', resetOrderFormUI);
      document.getElementById('btnSaveOrder').addEventListener('click', () => {
        const m = orderMetrics({ zone: document.getElementById('fZone').value, combo: orderForm.combo, matrix: orderForm.matrix, date: state.activeDate });
        if (m.cups <= 0) { toast('Agrega al menos 1 pieza o kilo combinado.'); return; }
        if (m.rev < Number(document.getElementById('fDeposit').value)) {toast('El anticipo supera el total.'); return;}
        pushUndo();
        const day = getDay(state.activeDate);
        const ord = {
          id: 'ord-' + Date.now(), date: state.activeDate,
          client: document.getElementById('fClient').value.trim() || ('Pedido #' + (day.orders.length + 1)),
          phone: document.getElementById('fPhone').value.trim(),
          colonia: document.getElementById('fColonia').value.trim(),
          address: document.getElementById('fAddress').value.trim(),
          time: document.getElementById('fTime').value || '',
          zone: document.getElementById('fZone').value,
          payment: document.getElementById('fPayment').value,
          deposit: Math.max(0, Number(document.getElementById('fDeposit').value) || 0),
          channel: document.getElementById('fChannel').value || 'WhatsApp',
          invoiceable: document.getElementById('fInvoiceable').value === 'si',
          rfc: document.getElementById('fClientRFC').value.trim(),
          payLink: document.getElementById('fPayLink').value.trim(),
          branch: document.getElementById('fBranch').value || 'p1',
          status: 'pendiente', combo: orderForm.combo,
          matrix: JSON.parse(JSON.stringify(orderForm.matrix)),
        };
        day.orders.unshift(ord);
        takeStock(ord);
        logAudit(`Nuevo pedido: ${ord.client} (${money(m.rev)})`);
        resetOrderFormUI();
        newOrderDrawer.classList.add('hidden');
        btnToggleNewOrder.textContent = '+ Nuevo pedido';
        filterMode = 'all';
        renderCurrentView(); saveState(); window.scrollTo(0,0);
        toast('Pedido guardado · ' + money(m.rev),true);
      });
      // Checklist, Rates, Labels, Share Image, Print
      document.getElementById('prodChecklist').addEventListener('change', (e) => {
        const cb = e.target.closest('input[data-act="toggle-check"]'); if (!cb) return;
        getDay(state.activeDate).checklist[cb.dataset.key] = cb.checked; renderHoySummary(); renderDailyPulseBar(); saveState();
      });
      document.getElementById('prodPhilaRate').addEventListener('input', (e) => { state.inventory.philaPerLiter = Math.max(0, Number(e.target.value) || 0); renderHoySummary(); renderDailyPulseBar(); saveState(); });
      document.getElementById('prodLalaRate').addEventListener('input', (e) => { state.inventory.lalaPerLiter = Math.max(0, Number(e.target.value) || 0); renderHoySummary(); renderDailyPulseBar(); saveState(); });
      document.getElementById('btnPrintProd').addEventListener('click', () => window.DipsAndroid ? window.DipsAndroid.printPage('') : window.print());
      document.getElementById('btnOpenLabels').addEventListener('click', openLabelsModal);
      document.getElementById('btnCloseLabels').addEventListener('click', () => document.getElementById('labelsModal').classList.add('hidden'));
      document.getElementById('labelQtyInputs').addEventListener('input', updateLabelsPreview);
      document.getElementById('btnPrintLabelsSheet').addEventListener('click', () => {
        const { html, total } = buildLabelsMarkup();
        if (!total) { toast('No hay etiquetas para imprimir.'); return; }
        document.getElementById('labelsModal').classList.add('hidden');
        printCustomMarkup(html);
      });
      document.getElementById('btnShareImgDay').addEventListener('click', () => {
        drawShareableReport(currentHoyProduction(), `Resumen del día · ${state.activeDate}`, 'Producción e ingresos diarios');
      });
      document.getElementById('btnShareImgSeason').addEventListener('click', () => {
        drawShareableReport(computeProductionFromOrders(state.season.orders), `Temporada: ${state.season.name}`, `Cierre ${state.season.deadline} · Entregas ${state.season.deliveryDate}`);
      });
      document.getElementById('btnCloseShareImg').addEventListener('click', () => document.getElementById('shareImgModal').classList.add('hidden'));
      document.getElementById('btnDownloadPng').addEventListener('click', () => {
        const a = document.createElement('a');
        a.download = `resumen_dips_dona_conchy_${state.activeDate}.png`;
        a.href = document.getElementById('shareCanvas').toDataURL('image/png');
        if (window.DipsAndroid) return window.DipsAndroid.save(a.download,a.href.split(',')[1]);
        a.click(); toast('Imagen PNG descargada');
      });
      // Monthly PDF Print
      document.getElementById('btnPrintMonthlyPDF').addEventListener('click', () => {
        const m = gatherRangeStats(30, 0);
        const html = `
          <div style="font-family:sans-serif; padding:20px;">
            <h1 style="color:#6B1D2F; margin:0;">Dips de Doña Conchy — Reporte Mensual</h1>
            <p style="color:#555;">Periodo: ${m.startDate} a ${m.endDate} · Chenkú, Mérida · WhatsApp __DISPLAY__</p>
            <hr/>
            <p><strong>Ingresos totales:</strong> ${money(m.rev)} MXN | <strong>Ganancia neta estimada:</strong> ${money(m.profit)} MXN</p>
            <p><strong>Pedidos:</strong> ${m.orders} | <strong>Piezas vendidas:</strong> ${m.pieces} | <strong>Ticket promedio:</strong> ${money(m.avgTicket)}</p>
            <p><strong>Sabor más vendido:</strong> ${m.topFlavor} | <strong>Tamaño más vendido:</strong> ${m.topSize} | <strong>Mejor día:</strong> ${m.bestDay.date} (${money(m.bestDay.rev)})</p>
            <h3>Desglose por día</h3>
            <table style="width:100%; border-collapse:collapse; font-size:12px;">
              <thead><tr><th style="border-bottom:1px solid #999; text-align:left; padding:6px;">Fecha</th><th style="border-bottom:1px solid #999; text-align:right; padding:6px;">Ingreso</th><th style="border-bottom:1px solid #999; text-align:right; padding:6px;">Ganancia est.</th></tr></thead>
              <tbody>${m.series.filter(x => x.rev > 0).map(x => `<tr><td style="padding:5px; border-bottom:1px solid #ddd;">${x.date}</td><td style="padding:5px; text-align:right; border-bottom:1px solid #ddd;">${money(x.rev)}</td><td style="padding:5px; text-align:right; border-bottom:1px solid #ddd;">${money(x.profit)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        `;
        printCustomMarkup(html);
      });
      // Notifications Modal
      function openNotifModal() {
        const list = collectNotifications();
        const body = document.getElementById('notifModalBody');
        body.innerHTML = list.length === 0
          ? `<div class="alert alert-ok">Todo al día: no hay alertas ni pendientes críticos.</div>`
          : list.map((n, idx) => `<div class="alert alert-${n.type}"><span>${esc(n.text)}</span><button type="button" class="btn btn-xs btn-outline" data-notif-idx="${idx}">Ir</button></div>`).join('');
        body.onclick = (e) => {
          const b = e.target.closest('button[data-notif-idx]'); if (!b) return;
          document.getElementById('notifModal').classList.add('hidden');
          list[Number(b.dataset.notifIdx)].action();
        };
        document.getElementById('notifModal').classList.remove('hidden');
      }
      document.getElementById('btnOpenNotif').addEventListener('click', openNotifModal);
      document.getElementById('btnCloseNotif').addEventListener('click', () => document.getElementById('notifModal').classList.add('hidden'));
      // Moto Mode Events
      document.getElementById('btnStartMotoMode').addEventListener('click', () => {
        motoIndex = 0;
        const stops = getOrderedRouteStops();
        const firstPending = stops.findIndex(s => s.ord.status !== 'pagado' && s.ord.status !== 'entregado');
        if (firstPending >= 0) motoIndex = firstPending;
        renderMotoMode();
        document.getElementById('motoOverlay').classList.remove('hidden');
      });
      document.getElementById('btnExitMoto').addEventListener('click', () => {
        document.getElementById('motoOverlay').classList.add('hidden');
        renderCurrentView();
      });
      // Calendar & Recurring Events
      document.getElementById('calSubMonth').addEventListener('click', () => { state.calSubMode = 'month'; renderCalendar(); saveState(); });
      document.getElementById('calSubWeek').addEventListener('click', () => { state.calSubMode = 'week'; renderCalendar(); saveState(); });
      document.getElementById('calSubRecur').addEventListener('click', () => { state.calSubMode = 'recur'; renderCalendar(); saveState(); });
      document.getElementById('btnCalPrev').addEventListener('click', () => {
        if (state.calSubMode === 'week') state.activeDate = addDaysISO(state.activeDate, -7);
        else { state.calMonth -= 1; if (state.calMonth < 0) { state.calMonth = 11; state.calYear -= 1; } }
        renderCalendar(); saveState();
      });
      document.getElementById('btnCalNext').addEventListener('click', () => {
        if (state.calSubMode === 'week') state.activeDate = addDaysISO(state.activeDate, 7);
        else { state.calMonth += 1; if (state.calMonth > 11) { state.calMonth = 0; state.calYear += 1; } }
        renderCalendar(); saveState();
      });
      document.getElementById('inputHeavyThreshold').addEventListener('input', (e) => {
        state.heavyThreshold = Math.max(5, parseInt(e.target.value, 10) || 15); renderCalendar(); saveState();
      });
      document.getElementById('btnAddRecurring').addEventListener('click', () => {
        const client = document.getElementById('rcClient').value.trim();
        if (!client) { toast('Escribe el nombre del cliente.'); return; }
        pushUndo();
        state.recurring.push({
          id: 'rec-' + Date.now(), client,
          phone: document.getElementById('rcPhone').value.trim(),
          colonia: document.getElementById('rcColonia').value.trim(),
          dayOfWeek: Number(document.getElementById('rcDay').value),
          pack: document.getElementById('rcPack').value,
          payment: document.getElementById('rcPayment').value, active: true,
        });
        document.getElementById('rcClient').value = '';
        renderCalendar(); saveState(); toast('Pedido recurrente programado');
      });
      document.getElementById('btnGenerateRecurToday').addEventListener('click', () => { generateRecurringForDate(state.activeDate, false); renderCurrentView(); });
      // Global Delegated Clicks
      document.body.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'open-notif') { openNotifModal(); return; }
        if (act === 'cal-toggle-close') {
          e.stopPropagation();
          const d = btn.dataset.date;
          if (state.closedDays[d]) delete state.closedDays[d]; else state.closedDays[d] = true;
          renderCalendar(); saveState(); return;
        }
        if (act === 'cal-open') {
          state.activeDate = btn.dataset.date; generateRecurringForDate(state.activeDate, true); switchView('hoy'); return;
        }
        if (act === 'del-recur') {
          pushUndo(); state.recurring = state.recurring.filter(r => r.id !== btn.dataset.id); renderCalendar(); saveState(); toast('Regla eliminada'); return;
        }
        if (act === 'toggle-promo') {
          const pr = state.promos.find(p => p.id === btn.dataset.id); if (pr) { pr.active = !pr.active; renderCosts(); saveState(); } return;
        }
        if (act === 'del-promo') {
          pushUndo(); state.promos = state.promos.filter(p => p.id !== btn.dataset.id); renderCosts(); saveState(); toast('Promoción eliminada'); return;
        }
        if (act === 'moto-prev') { const s = getOrderedRouteStops(); motoIndex = (motoIndex - 1 + s.length) % Math.max(1, s.length); renderMotoMode(); return; }
        if (act === 'moto-next') { const s = getOrderedRouteStops(); motoIndex = (motoIndex + 1) % Math.max(1, s.length); renderMotoMode(); return; }
        if (act === 'moto-delivered' || act === 'moto-paid') {
          const ord = getDay(state.activeDate).orders.find(o => o.id === btn.dataset.id);
          if (ord) {
            pushUndo();
            ord.status = act === 'moto-paid' ? 'pagado' : 'entregado';
            saveState();
            const s = getOrderedRouteStops();
            if (motoIndex < s.length - 1) motoIndex++;
            renderMotoMode();
            toast(act === 'moto-paid' ? 'Cobrado — siguiente parada' : 'Entregado — siguiente parada');
          }
          return;
        }
        if (['advance-status', 'mark-paid', 'del-order', 'dup-order', 'edit-order'].includes(act)) {
          const scope = btn.dataset.scope, id = btn.dataset.id;
          const arr = scope === 'season' ? state.season.orders : getDay(state.activeDate).orders;
          const idx = arr.findIndex(o => o.id === id);
          if (idx === -1) return;
          if (act === 'advance-status') {
            pushUndo(); const st = STATUSES.find(s => s.id === arr[idx].status) || STATUSES[0]; arr[idx].status = st.next;
            renderCurrentView(); saveState(); toast(`Estado: ${STATUSES.find(s => s.id === st.next).label}`);
          } else if (act === 'mark-paid') {
            pushUndo(); arr[idx].status = 'pagado'; renderCurrentView(); saveState(); toast('Pedido pagado');
          } else if (act === 'dup-order') {
            pushUndo(); const clone = JSON.parse(JSON.stringify(arr[idx]));
            clone.id = (scope === 'season' ? 'sord-' : 'ord-') + Date.now(); clone.status = 'pendiente'; clone.deposit = 0;
            arr.unshift(clone); takeStock(clone);
            renderCurrentView(); saveState(); toast(`Pedido de ${clone.client} duplicado`);
          } else if (act === 'edit-order') {
            const o = arr[idx]; editingOrderRef = { scope, id };
            document.getElementById('eoClient').value = o.client || '';
            document.getElementById('eoPhone').value = o.phone || '';
            document.getElementById('eoColonia').value = o.colonia || '';
            document.getElementById('eoAddress').value = o.address || '';
            document.getElementById('eoTime').value = o.time || '';
            document.getElementById('eoZone').value = o.zone || 'Mérida (envío)';
            document.getElementById('eoPayment').value = o.payment || '';
            document.getElementById('eoDeposit').value = o.deposit || 0;
            document.getElementById('editOrderModal').classList.remove('hidden');
          } else if (act === 'del-order') {
            const targetOrd = arr[idx];
            pushUndo(); returnStock(targetOrd);
            arr.splice(idx, 1); renderCurrentView(); saveState(); toast(`Pedido de ${targetOrd.client} eliminado`, true);
          }
        } else if (act === 'open-day') { state.activeDate = btn.dataset.date; switchView('hoy'); }
        else if (act === 'del-day') {
          const dk = btn.dataset.date;
          askConfirm('Eliminar día', '¿Borrar el ' + dk + ' y sus pedidos?', () => { pushUndo(); releaseDay(dk); delete state.days[dk]; renderCurrentView(); saveState(); toast('Día eliminado', true); });
        } else if (act === 'inv-add') {
          pushUndo(); state.inventory.items[btn.dataset.id].stock = Number((state.inventory.items[btn.dataset.id].stock + Number(btn.dataset.amt)).toFixed(2));
          renderInventory(); renderNavBadges(); saveState();
        } else if (act === 'restore-snap') {
          try {
            const snaps = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) || '[]');
            const found = snaps[Number(btn.dataset.idx)];
            if (found) {
              askConfirm('Restaurar respaldo automático', `¿Restaurar la copia del ${found.date} (${found.savedAt})?`, () => {
                pushUndo(); state = JSON.parse(found.data); saveState();
                document.getElementById('backupModal').classList.add('hidden');
                switchView(state.activeView || 'hoy'); toast('Versión restaurada');
              });
            }
          } catch (err) {}
        }
      });
      // Edit Order Modal
      document.getElementById('btnCloseEditOrder').addEventListener('click', () => { document.getElementById('editOrderModal').classList.add('hidden'); editingOrderRef = null; });
      document.getElementById('btnSaveEditOrder').addEventListener('click', () => {
        if (!editingOrderRef) return;
        const arr = editingOrderRef.scope === 'season' ? state.season.orders : getDay(state.activeDate).orders;
        const ord = arr.find(o => o.id === editingOrderRef.id);
        if (ord) {
          pushUndo();
          ord.client = document.getElementById('eoClient').value.trim() || ord.client;
          ord.phone = document.getElementById('eoPhone').value.trim();
          ord.colonia = document.getElementById('eoColonia').value.trim();
          ord.address = document.getElementById('eoAddress').value.trim();
          ord.time = document.getElementById('eoTime').value;
          const newZone=document.getElementById('eoZone').value;
          if(ord.zone!==newZone){ord.zone=newZone;lockPrice(ord);}
          ord.payment = document.getElementById('eoPayment').value;
          ord.deposit = Math.min(orderMetrics(ord).rev, Math.max(0, Number(document.getElementById('eoDeposit').value) || 0));
          saveState(); renderCurrentView(); toast('Pedido actualizado');
        }
        document.getElementById('editOrderModal').classList.add('hidden'); editingOrderRef = null;
      });
      // Bread, Route, Season, Costs, Sim, Promos, Clients
      document.getElementById('btnBread250').addEventListener('click', () => { state.breadMode = 'per250'; renderCurrentView(); saveState(); });
      document.getElementById('btnBreadCup').addEventListener('click', () => { state.breadMode = 'perCup'; renderCurrentView(); saveState(); });
      document.getElementById('chkShowPickupInRoute').addEventListener('change', (e) => { state.showPickupInRoute = e.target.checked; renderRoute(); saveState(); });
      document.getElementById('btnRouteSmart').addEventListener('click', () => { state.routeMode = 'smart'; renderRoute(); saveState(); });
      document.getElementById('btnRouteTime').addEventListener('click', () => { state.routeMode = 'time'; renderRoute(); saveState(); });
      ['sName', 'sDeadline', 'sDelivery', 'sMaxPieces'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
          state.season.name = document.getElementById('sName').value;
          state.season.deadline = document.getElementById('sDeadline').value;
          state.season.deliveryDate = document.getElementById('sDelivery').value;
          state.season.maxPieces = Math.max(1, parseInt(document.getElementById('sMaxPieces').value, 10) || 1);
          renderSeason(); saveState();
        });
      });
      document.getElementById('btnSComboMinus').addEventListener('click', () => { seasonForm.combo = Math.max(0, seasonForm.combo - 1); document.getElementById('sfCombo').value = seasonForm.combo; updateOrderFormValidation(true); });
      document.getElementById('btnSComboPlus').addEventListener('click', () => { seasonForm.combo = Math.min(99, seasonForm.combo + 1); document.getElementById('sfCombo').value = seasonForm.combo; updateOrderFormValidation(true); });
      document.getElementById('sfCombo').addEventListener('input', (e) => { seasonForm.combo = Math.max(0, parseInt(e.target.value, 10) || 0); updateOrderFormValidation(true); });
      document.getElementById('sfZone').addEventListener('change', () => updateOrderFormValidation(true));
      document.getElementById('seasonFormFlavors').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-act="sf-step"]'); if (!b) return;
        seasonForm.matrix[b.dataset.f][b.dataset.s] = Math.max(0, Math.min(99, (seasonForm.matrix[b.dataset.f][b.dataset.s] || 0) + parseInt(b.dataset.d, 10)));
        renderOrderFormSteppers('seasonFormFlavors', seasonForm, 'sf'); updateOrderFormValidation(true);
      });
      document.getElementById('btnSaveSeasonOrder').addEventListener('click', () => {
        const m = orderMetrics({ zone: document.getElementById('sfZone').value, combo: seasonForm.combo, matrix: seasonForm.matrix, date: state.season.deliveryDate });
        if (m.rev <= 0) { toast('Agrega al menos 1 pieza.'); return; }
        const curP = computeProductionFromOrders(state.season.orders);
        const addFn = () => {
          pushUndo();
          const ord = {
            id: 'sord-' + Date.now(), date: state.season.deliveryDate || todayISO(),
            client: document.getElementById('sfClient').value.trim() || ('Temporada #' + (state.season.orders.length + 1)),
            phone: document.getElementById('sfPhone').value.trim(), colonia: document.getElementById('sfColonia').value.trim(),
            address: '', time: '', zone: document.getElementById('sfZone').value, payment: document.getElementById('sfPayment').value,
            deposit: 0, status: 'pendiente', combo: seasonForm.combo, matrix: JSON.parse(JSON.stringify(seasonForm.matrix)),
          };
          state.season.orders.unshift(ord); takeStock(ord);
          ['sfClient', 'sfPhone', 'sfColonia'].forEach(id => { document.getElementById(id).value = ''; });
          seasonForm = { combo: 0, matrix: emptyMatrix() }; renderCurrentView(); saveState(); toast('Pedido guardado en temporada');
        };
        if (curP.cups.total + m.cups > state.season.maxPieces) askConfirm('Cupo superado', `Llegarías a ${curP.cups.total + m.cups} piezas (cupo: ${state.season.maxPieces}). ¿Continuar?`, addFn);
        else addFn();
      });
      document.getElementById('btnCopySeasonReminder').addEventListener('click', () => {
        const s = state.season;
        copyText(`Que tal, buenas tardes 😃 Les recordamos que para ${s.name} cerramos pedidos el ${s.deadline} y entregamos únicamente el ${s.deliveryDate} (horario por definir). ¡Aparta tus Dips de Doña Conchy al __DISPLAY__! Para servirle 😁`, 'Recordatorio de temporada copiado');
      });
      document.getElementById('inputMonthlyGoal').addEventListener('input', (e) => { state.monthlyGoal = Math.max(500, Number(e.target.value) || 500); renderHistorial(); saveState(); });
      document.getElementById('btnRangeWeek').addEventListener('click', () => { state.statsRange = 'week'; renderHistorial(); saveState(); });
      document.getElementById('btnRangeMonth').addEventListener('click', () => { state.statsRange = 'month'; renderHistorial(); saveState(); });
      document.getElementById('invPhilaPerL').addEventListener('input', (e) => { state.inventory.philaPerLiter = Math.max(0, Number(e.target.value) || 0); saveState(); });
      document.getElementById('invLalaPerL').addEventListener('input', (e) => { state.inventory.lalaPerLiter = Math.max(0, Number(e.target.value) || 0); saveState(); });
      document.getElementById('inventoryList').addEventListener('input', (e) => {
        const i = e.target.closest('input[data-act]'); if (!i) return;
        const val = Math.max(0, Number(i.value) || 0);
        if (i.dataset.act === 'inv-stock') state.inventory.items[i.dataset.id].stock = val;
        if (i.dataset.act === 'inv-min') state.inventory.items[i.dataset.id].min = val;
        renderNavBadges(); saveState();
      });
      document.getElementById('inventoryList').addEventListener('change', renderInventory);
      document.getElementById('btnCopyShopping').addEventListener('click', () => {
        const lines = ['LISTA DE COMPRAS — DIPS DE DOÑA CONCHY'];
        INVENTORY_ITEMS.forEach(it => { const r = state.inventory.items[it.id]; if (r.stock <= r.min) lines.push(`• ${it.name}: comprar ~${Math.max(1, Math.ceil(r.min * 2 - r.stock))} ${it.unit}`); });
        copyText(lines.join('\n'), 'Lista de compras copiada');
      });
      document.getElementById('costSubUnit').addEventListener('click', () => { state.costSubMode = 'unit'; renderCostsHub(); saveState(); });
      document.getElementById('costSubSim').addEventListener('click', () => { state.costSubMode = 'sim'; renderCostsHub(); saveState(); });
      document.getElementById('costSubPromos').addEventListener('click', () => { state.costSubMode = 'promos'; renderCostsHub(); saveState(); });
      document.getElementById('costsInputsGrid').addEventListener('input', (e) => { const i = e.target.closest('input[data-act="cost-unit"]'); if (!i) return; state.costs[i.dataset.k] = Math.max(0, Number(i.value) || 0); renderCosts(); saveState(); });
      document.getElementById('flavorCostsGrid').addEventListener('input', (e) => { const i = e.target.closest('input[data-act="cost-flavor"]'); if (!i) return; state.costs.flavorPerLiter[i.dataset.f] = Math.max(0, Number(i.value) || 0); renderCosts(); saveState(); });
      ['simP250', 'simIng', 'simVol'].forEach(id => document.getElementById(id).addEventListener('input', renderSimulator));
      document.getElementById('simFixed').addEventListener('input', (e) => { state.fixedExpenses = Math.max(0, Number(e.target.value) || 0); renderSimulator(); saveState(); });
      document.getElementById('btnAddPromo').addEventListener('click', () => {
        const name = document.getElementById('prName').value.trim();
        if (!name) { toast('Escribe un nombre para la promoción.'); return; }
        pushUndo();
        state.promos.unshift({
          id: 'pr-' + Date.now(), name,
          type: document.getElementById('prType').value,
          value: Number(document.getElementById('prVal').value) || 0,
          start: document.getElementById('prStart').value || todayISO(),
          end: document.getElementById('prEnd').value || addDaysISO(todayISO(), 7),
          active: true,
        });
        document.getElementById('prName').value = ''; renderCosts(); saveState(); toast('Promoción agregada y activada');
      });
      document.getElementById('clientSearch').addEventListener('input', renderClientsWithLoyalty);
      document.getElementById('btnFilterInactive').addEventListener('click', () => { state.filterInactiveClients = !state.filterInactiveClients; renderClientsWithLoyalty(); saveState(); });
      document.getElementById('clientsList').addEventListener('input', (e) => { const i = e.target.closest('input[data-act="client-note"]'); if (!i) return; state.clientNotes[i.dataset.key] = i.value; saveState(); });
      document.getElementById('btnCopyProd').addEventListener('click', () => copyText(buildProdText(currentHoyProduction(), `PRODUCCIÓN (${state.activeDate})`), 'Lista de producción copiada'));
      document.getElementById('btnCopyDaySummary').addEventListener('click', () => copyText(buildDaySummaryText(), 'Resumen del día copiado para WhatsApp'));
      document.getElementById('btnCopySeasonSummary').addEventListener('click', () => copyText(buildProdText(computeProductionFromOrders(state.season.orders), `TEMPORADA: ${state.season.name}`), 'Lista de temporada copiada'));
      document.getElementById('btnExportCSV').addEventListener('click', exportCSV);
      // Clear Day, Backup, PIN & Snapshots
      function triggerClearDay() {
        askConfirm('Limpiar día', '¿Eliminar los pedidos y el conteo de ' + state.activeDate + '?', () => {
          pushUndo(); releaseDay(state.activeDate); state.days[state.activeDate] = { quickCombo: 0, quickMatrix: emptyMatrix(), checklist: {}, orders: [] };
        renderCurrentView(); saveState(); toast(`Día ${state.activeDate} limpiado`, true); });
      }
      document.getElementById('btnClearDay').addEventListener('click', triggerClearDay);
      document.getElementById('btnClearDayFromModal').addEventListener('click', () => { document.getElementById('backupModal').classList.add('hidden'); triggerClearDay(); });
      document.getElementById('btnConfirmCancel').addEventListener('click', () => { document.getElementById('confirmModal').classList.add('hidden'); confirmCallback = null; });
      document.getElementById('btnConfirmOk').addEventListener('click', () => {
        document.getElementById('confirmModal').classList.add('hidden');
        if (confirmCallback) { const fn = confirmCallback; confirmCallback = null; fn(); }
      });
      function renderBackupModal() {
        document.getElementById('pinStatusLabel').textContent = state.pin ? 'PIN de 4 dígitos ACTIVO (se pedirá al abrir).' : 'PIN desactivado.';
        try {
          const snaps = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) || '[]');
          document.getElementById('snapshotsList').innerHTML = snaps.length === 0
            ? `<div class="text-xs muted">Sin copias automáticas todavía.</div>`
            : snaps.map((s, idx) => `<div class="row-between text-xs"><span>${s.date} (${s.savedAt})</span><button type="button" class="btn btn-xs btn-outline" data-act="restore-snap" data-idx="${idx}">Restaurar</button></div>`).join('');
        } catch (e) {}
      }
      document.getElementById('btnOpenBackup').addEventListener('click', () => { renderBackupModal(); document.getElementById('backupModal').classList.remove('hidden'); });
      document.getElementById('btnCloseBackup').addEventListener('click', () => document.getElementById('backupModal').classList.add('hidden'));
      document.getElementById('btnSetPin').addEventListener('click', () => {
        const p = document.getElementById('inputNewPin').value.trim();
        if (!/^\d{4}$/.test(p)) { toast('El PIN debe tener exactamente 4 dígitos numéricos.'); return; }
        state.pin = state.rolePins.dueno = p; document.getElementById('inputNewPin').value = ''; saveState(); renderBackupModal(); toast('PIN activado');
      });
      document.getElementById('btnRemovePin').addEventListener('click', () => { state.pin = state.rolePins.dueno = ''; saveState(); renderBackupModal(); toast('PIN eliminado'); });
      document.getElementById('btnExportJSON').addEventListener('click', () => {
        const filename = `respaldo_dips_dona_conchy_${todayISO()}.json`;
        downloadFile(JSON.stringify(state), filename, 'application/json');
        if (!window.DipsAndroid) toast('Descarga solicitada. Verifica el archivo.');
      });
      // PIN Pad Logic
      function updatePinDots() {
        document.querySelectorAll('#pinDots .pin-dot').forEach((d, i) => d.classList.toggle('filled', i < pinBuffer.length));
      }
      document.getElementById('pinPad').addEventListener('click', (e) => {
        const k = e.target.closest('button[data-pk]'); if (!k) return;
        const val = k.dataset.pk;
        if (val === 'clr') pinBuffer = '';
        else if (val === 'del') pinBuffer = pinBuffer.slice(0, -1);
        else if (pinBuffer.length < 4) pinBuffer += val;
        updatePinDots();
        if (pinBuffer.length === 4) {
          const rp = state.rolePins || {};
          let matchedRole = null;
          if (pinBuffer === state.pin || (rp.dueno && pinBuffer === rp.dueno)) matchedRole = 'dueno';
          else if (rp.produccion && pinBuffer === rp.produccion) matchedRole = 'produccion';
          else if (rp.repartidor && pinBuffer === rp.repartidor) matchedRole = 'repartidor';
          if (matchedRole) {
            state.activeRole = matchedRole;
            undoStack=[];document.getElementById('btnUndo').disabled=true;
            document.getElementById('backupModal').classList.add('hidden');
            document.getElementById('pinOverlay').classList.add('hidden');
            pinBuffer = ''; updatePinDots();
            applyRolePermissions();
            logAudit(`Inicio de sesión con perfil ${roleLabel(matchedRole)}`);
            saveState();
          } else {
            document.getElementById('pinPromptText').textContent = 'PIN incorrecto, intenta de nuevo';
            pinBuffer = ''; updatePinDots();
          }
        }
      });
      // Keyboard Shortcuts
      document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); doUndo(); }
        if (e.altKey) {
          const views = ['hoy', 'ruta', 'calendario', 'temporada', 'historial', 'inventario', 'costos', 'clientes', 'catalogo'];
          const idx = parseInt(e.key, 10) - 1;
          if (idx >= 0 && idx < views.length) { e.preventDefault(); switchView(views[idx]); }
          else if (e.key.toLowerCase() === 'n') { e.preventDefault(); state.hoySubMode = 'orders'; switchView('hoy'); document.getElementById('fClient').focus(); }
          else if (e.key.toLowerCase() === 'c') { e.preventDefault(); copyText(buildDaySummaryText(), 'Resumen del día copiado'); }
        }
      });
      // =========================================================================
      // V5 MODULES: RECETARIO, MERMAS, PRONÓSTICO, COMPRAS, LEALTAD, ENCUESTAS,
      //             GASOLINA/ZONAS, ENVÍOS/HISTORIAL, POS PUESTO, CATÁLOGO+QR, BITÁCORA
      // =========================================================================
      // ---- 1. RECETARIO Y COSTO REAL POR SABOR ----
      function renderCostsHub() {
        syncCostsFromRecipes();
        const mode = state.costSubMode || 'unit';
        document.getElementById('costSubUnit').classList.toggle('active', mode === 'unit');
        document.getElementById('costSubRecipe').classList.toggle('active', mode === 'recipe');
        document.getElementById('costSubSim').classList.toggle('active', mode === 'sim');
        document.getElementById('costSubPromos').classList.toggle('active', mode === 'promos');
        document.getElementById('costSubCash').classList.toggle('active', mode === 'cash');
        document.getElementById('costSubHelper').classList.toggle('active', mode === 'helper');
        document.getElementById('costSubTax').classList.toggle('active', mode === 'tax');
        document.getElementById('costSubWholesale').classList.toggle('active', mode === 'wholesale');
        document.getElementById('costSubRecon').classList.toggle('active', mode === 'recon');
        document.getElementById('panelCostUnit').classList.toggle('hidden', mode !== 'unit');
        document.getElementById('panelCostRecipe').classList.toggle('hidden', mode !== 'recipe');
        document.getElementById('panelCostSim').classList.toggle('hidden', mode !== 'sim');
        document.getElementById('panelCostPromos').classList.toggle('hidden', mode !== 'promos');
        document.getElementById('panelCostCash').classList.toggle('hidden', mode !== 'cash');
        document.getElementById('panelCostHelper').classList.toggle('hidden', mode !== 'helper');
        document.getElementById('panelCostTax').classList.toggle('hidden', mode !== 'tax');
        document.getElementById('panelCostWholesale').classList.toggle('hidden', mode !== 'wholesale');
        document.getElementById('panelCostRecon').classList.toggle('hidden', mode !== 'recon');
        renderCosts();
        if (mode === 'recipe') renderRecipeEditor();
        if (mode === 'promos') renderShippingRulesAndHistory();
        if (mode === 'cash') renderCashFlowView();
        if (mode === 'helper') renderHelperView();
        if (mode === 'tax') renderTaxView();
        if (mode === 'wholesale') renderWholesaleView();
        if (mode === 'recon') renderReconView();
      }
      function renderRecipeEditor() {
        const fid = state.activeRecipeFlavor || 'ajo';
        document.querySelectorAll('#recipeFlavorTabs button').forEach(b => b.classList.toggle('active', b.dataset.rf === fid));
        const list = state.recipes[fid] || [];
        const costPerL = list.reduce((a, ing) => a + (Number(ing.qtyPerL) || 0) * ((Number(ing.packCost) || 0) / Math.max(1, Number(ing.packSize) || 1)), 0);
        const c250 = unitCost(fid, 's250'), c500 = unitCost(fid, 's500'), c1000 = unitCost(fid, 's1000');
        const m250 = Math.round(((50 - c250) / 50) * 100);
        document.getElementById('recipeSummaryStrip').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Ingredientes / L</div><div class="s-val" style="color:var(--vino);">${moneyDec(costPerL)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Costo real 250 g</div><div class="s-val">${moneyDec(c250)}</div><div class="text-xs muted">Margen ${m250}%</div></div>
          <div class="stat-pill"><div class="s-lbl">Costo real 1/2 kg</div><div class="s-val">${moneyDec(c500)}</div><div class="text-xs muted">Margen ${Math.round(((100 - c500) / 100) * 100)}%</div></div>
          <div class="stat-pill"><div class="s-lbl">Costo real 1 kg</div><div class="s-val">${moneyDec(c1000)}</div><div class="text-xs muted">Margen ${Math.round(((200 - c1000) / 200) * 100)}%</div></div>
        `;
        document.getElementById('recipeIngredientsList').innerHTML = list.length === 0
          ? `<div class="text-sm muted">Sin ingredientes en esta receta.</div>`
          : list.map((ing, idx) => {
            const lineCost = (Number(ing.qtyPerL) || 0) * ((Number(ing.packCost) || 0) / Math.max(1, Number(ing.packSize) || 1));
            return `
              <div class="inv-row" style="grid-template-columns:1.5fr 95px 95px 95px 80px auto; gap:8px;">
                <div><div class="fw-bold text-sm">${esc(ing.name)}</div><div class="text-xs muted">Proveedor: ${esc(ing.provider || 'super')} · Costo/L: <strong>${moneyDec(lineCost)}</strong></div></div>
                <div><label class="text-xs muted">Cant/L (${esc(ing.unit)})</label><input type="number" min="0" step="1" class="input" style="min-height:34px; padding:4px 6px;" value="${ing.qtyPerL}" data-rec-idx="${idx}" data-rec-f="qtyPerL" /></div>
                <div><label class="text-xs muted">Paq. ($)</label><input type="number" min="0" step="0.5" class="input" style="min-height:34px; padding:4px 6px;" value="${ing.packCost}" data-rec-idx="${idx}" data-rec-f="packCost" /></div>
                <div><label class="text-xs muted">Cont. (${esc(ing.unit)})</label><input type="number" min="1" step="1" class="input" style="min-height:34px; padding:4px 6px;" value="${ing.packSize}" data-rec-idx="${idx}" data-rec-f="packSize" /></div>
                <div><label class="text-xs muted">Costo/L</label><div class="fw-bold text-sm" style="padding-top:6px;">${moneyDec(lineCost)}</div></div>
                <button type="button" class="btn btn-xs btn-danger" data-rec-del="${idx}">Quitar</button>
              </div>
            `;
          }).join('');
      }
      document.getElementById('costSubRecipe').addEventListener('click', () => { state.costSubMode = 'recipe'; saveState(); renderCostsHub(); });
      document.getElementById('recipeFlavorTabs').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-rf]'); if (!b) return;
        state.activeRecipeFlavor = b.dataset.rf; saveState(); renderRecipeEditor();
      });
      document.getElementById('recipeIngredientsList').addEventListener('change', (e) => {
        const inp = e.target.closest('input[data-rec-idx]'); if (!inp) return;
        pushUndo();
        const fid = state.activeRecipeFlavor || 'ajo';
        const idx = Number(inp.dataset.recIdx), field = inp.dataset.recF;
        const item = state.recipes[fid][idx];
        if (!item) return;
        item[field] = Math.max(field === 'packSize' ? 1 : 0, parseFloat(inp.value) || 0);
        if (state.ingredientStock[item.id]) {
          state.ingredientStock[item.id].packCost = item.packCost;
          state.ingredientStock[item.id].packSize = item.packSize;
        }
        syncCostsFromRecipes(); saveState(); renderRecipeEditor(); toast('Receta y costo real actualizados');
      });
      document.getElementById('recipeIngredientsList').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-rec-del]'); if (!btn) return;
        pushUndo();
        const fid = state.activeRecipeFlavor || 'ajo';
        state.recipes[fid].splice(Number(btn.dataset.recDel), 1);
        syncCostsFromRecipes(); saveState(); renderRecipeEditor(); toast('Ingrediente eliminado de la receta');
      });
      document.getElementById('btnAddRecipeIng').addEventListener('click', () => {
        const name = document.getElementById('recIngName').value.trim();
        const qtyPerL = parseFloat(document.getElementById('recIngQty').value) || 0;
        const unit = document.getElementById('recIngUnit').value;
        const provider = document.getElementById('recIngProv').value;
        const packCost = parseFloat(document.getElementById('recIngPackCost').value) || 0;
        const packSize = Math.max(1, parseFloat(document.getElementById('recIngPackSize').value) || 1);
        if (!name || qtyPerL <= 0) { toast('Escribe ingrediente y cantidad por litro'); return; }
        pushUndo();
        const fid = state.activeRecipeFlavor || 'ajo';
        const id = 'ing-' + name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) + '-' + Date.now().toString().slice(-3);
        state.recipes[fid].push({ id, name, qtyPerL, unit, packCost, packSize, provider });
        state.ingredientStock[id] = { name, unit, stock: packSize, min: Math.round(packSize * 0.5), provider, packCost, packSize };
        document.getElementById('recIngName').value = ''; document.getElementById('recIngQty').value = '';
        syncCostsFromRecipes(); saveState(); renderRecipeEditor(); toast('Ingrediente agregado a la receta');
      });
      // ---- 2. MERMAS Y DESPERDICIO + 4. LISTA DE COMPRAS INTELIGENTE ----
      function computeWeeklyWasteStats() {
        const today = todayISO();
        const startISO = addDaysISO(today, -6);
        let wasteEq250 = 0, wasteCost = 0, prodEq250 = 0;
        (state.waste || []).forEach(w => {
          if (w.date >= startISO && w.date <= today) {
            const sObj = SIZES.find(s => s.id === w.size) || SIZES[0];
            wasteEq250 += (Number(w.qty) || 0) * sObj.eq250;
            wasteCost += (Number(w.qty) || 0) * unitCost(w.flavor, w.size);
          }
        });
        for (let i = 0; i < 7; i++) {
          const dStr = addDaysISO(today, -i);
          const day = state.days[dStr];
          if (!day) continue;
          const p = computeDayCombined(day);
          prodEq250 += p.cups.s250 + p.cups.s500 * 2 + p.cups.s1000 * 4;
        }
        const denom = prodEq250 + wasteEq250;
        const pct = denom > 0 ? (wasteEq250 / denom) * 100 : 0;
        return { wasteEq250, wasteCost, prodEq250, pct };
      }
      function renderInventoryHub() {
        const mode = state.invSubMode || 'stock';
        document.getElementById('invSubStock').classList.toggle('active', mode === 'stock');
        document.getElementById('invSubShop').classList.toggle('active', mode === 'shop');
        document.getElementById('invSubWaste').classList.toggle('active', mode === 'waste');
        document.getElementById('invSubLots').classList.toggle('active', mode === 'lots');
        document.getElementById('invSubSupp').classList.toggle('active', mode === 'supp');
        document.getElementById('invSubMulti').classList.toggle('active', mode === 'multi');
        document.getElementById('panelInvStock').classList.toggle('hidden', mode !== 'stock');
        document.getElementById('panelInvShop').classList.toggle('hidden', mode !== 'shop');
        document.getElementById('panelInvWaste').classList.toggle('hidden', mode !== 'waste');
        document.getElementById('panelInvLots').classList.toggle('hidden', mode !== 'lots');
        document.getElementById('panelInvSupp').classList.toggle('hidden', mode !== 'supp');
        document.getElementById('panelInvMulti').classList.toggle('hidden', mode !== 'multi');
        const wm = computeWeeklyWasteStats();
        document.getElementById('badgeWasteAlert').classList.toggle('hidden', wm.pct <= 5);
        document.getElementById('badgeLotExpiry').classList.toggle('hidden', getExpiringSoonLots().length === 0);
        renderInventory();
        renderIngredientStockList();
        if (mode === 'shop') renderSmartShoppingList();
        if (mode === 'waste') renderWasteView();
        if (mode === 'lots') renderLotsAndQC();
        if (mode === 'supp') renderSuppliersView();
        if (mode === 'multi') renderMultiPointView();
      }
      function renderIngredientStockList() {
        const entries = Object.entries(state.ingredientStock || {});
        document.getElementById('ingredientStockList').innerHTML = entries.map(([id, item]) => {
          const low = item.stock <= item.min;
          return `
            <div class="inv-row" style="${low ? 'border-color:var(--danger); background:var(--danger-bg);' : ''}">
              <div><div class="fw-bold text-sm">${esc(item.name)}</div><div class="text-xs muted">Proveedor: ${esc(item.provider)} · Unidad: ${esc(item.unit)}</div></div>
              <div><label class="text-xs muted">Existencia (${esc(item.unit)})</label><input type="number" step="10" min="0" value="${item.stock}" class="input" style="min-height:36px; padding:4px 8px;" data-ing-id="${esc(id)}" data-ing-f="stock" /></div>
              <div><label class="text-xs muted">Mínimo (${esc(item.unit)})</label><input type="number" step="10" min="0" value="${item.min}" class="input" style="min-height:36px; padding:4px 8px;" data-ing-id="${esc(id)}" data-ing-f="min" /></div>
              <div style="text-align:right;">${low ? '<span class="badge st-pendiente">Bajo mínimo</span>' : '<span class="badge st-entregado">OK</span>'}</div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('ingredientStockList').addEventListener('change', (e) => {
        const inp = e.target.closest('input[data-ing-id]'); if (!inp) return;
        const item = state.ingredientStock[inp.dataset.ingId]; if (!item) return;
        item[inp.dataset.ingF] = Math.max(0, parseFloat(inp.value) || 0);
        saveState(); renderIngredientStockList(); toast('Stock de ingrediente actualizado');
      });
      function buildSmartShoppingData(horizon) {
        let plannedProd = finalizeProduction(emptyMatrix(), 0, {});
        const addProd = (p) => {
          plannedProd.cups.s250 += p.cups.s250; plannedProd.cups.s500 += p.cups.s500; plannedProd.cups.s1000 += p.cups.s1000;
          plannedProd.cups.total += p.cups.total; plannedProd.lids += p.lids; plannedProd.bread += p.bread;
          plannedProd.totalLiters += p.totalLiters;
          DISPLAY_FLAVORS.forEach(f => {
            plannedProd.flavors[f.id].liters += p.flavors[f.id].liters;
            plannedProd.flavors[f.id].labels += p.flavors[f.id].labels;
          });
        };
        if (horizon === 'today') addProd(currentHoyProduction());
        else if (horizon === 'tomorrow') addProd(computeDayCombined(getDay(addDaysISO(state.activeDate, 1))));
        else if (horizon === '3days') {
          for (let i = 0; i < 3; i++) addProd(computeDayCombined(getDay(addDaysISO(state.activeDate, i))));
        } else if (horizon === 'season') addProd(computeProductionFromOrders(state.season.orders || []));
        const groups = { super: [], mercado: [], empaques: [] };
        const inv = state.inventory.items;
        const c = state.costs;
        const packChecks = [
          { name: 'Vasos Jaguar 1/4 L (250 ml)', need: plannedProd.cups.s250, stock: inv.cup250.stock, min: inv.cup250.min, unit: 'pza', unitCost: c.cup250, prov: 'empaques' },
          { name: 'Vasos Jaguar 1/2 L', need: plannedProd.cups.s500, stock: inv.cup500.stock, min: inv.cup500.min, unit: 'pza', unitCost: c.cup500, prov: 'empaques' },
          { name: 'Vasos Jaguar 1 L', need: plannedProd.cups.s1000, stock: inv.cup1000.stock, min: inv.cup1000.min, unit: 'pza', unitCost: c.cup1000, prov: 'empaques' },
          { name: 'Tapas compartidas', need: plannedProd.lids, stock: inv.lids.stock, min: inv.lids.min, unit: 'pza', unitCost: c.lid, prov: 'empaques' },
          { name: 'Pan tostado (porciones)', need: plannedProd.bread, stock: inv.bread.stock, min: inv.bread.min, unit: 'pza', unitCost: c.bread, prov: 'super' },
        ];
        DISPLAY_FLAVORS.forEach(f => {
          const it = inv['lbl_' + f.id];
          packChecks.push({ name: `Etiquetas 6 cm ${f.name}`, need: plannedProd.flavors[f.id].labels, stock: it.stock, min: it.min, unit: 'pza', unitCost: c.label, prov: 'empaques' });
        });
        packChecks.forEach(pk => {
          const target = Math.max(pk.need, pk.min);
          const buy = Math.max(0, Math.ceil(target - pk.stock));
          if (buy > 0) groups[pk.prov].push({ name: pk.name, buy, unit: pk.unit, estCost: buy * pk.unitCost });
        });
        // Recipe ingredients needed across flavors
        const ingNeeds = {};
        DISPLAY_FLAVORS.forEach(f => {
          const lit = plannedProd.flavors[f.id].liters;
          (state.recipes[f.id] || []).forEach(ing => {
            if (!ingNeeds[ing.id]) ingNeeds[ing.id] = { ing, need: 0 };
            ingNeeds[ing.id].need += lit * (Number(ing.qtyPerL) || 0);
          });
        });
        Object.entries(ingNeeds).forEach(([id, obj]) => {
          const st = state.ingredientStock[id] || { stock: 0, min: 0, provider: obj.ing.provider || 'super', packCost: obj.ing.packCost, packSize: obj.ing.packSize };
          const target = Math.max(obj.need, st.min || 0);
          const deficit = Math.max(0, Math.ceil(target - (st.stock || 0)));
          if (deficit > 0) {
            const pSize = Math.max(1, Number(obj.ing.packSize) || 1);
            const packs = Math.ceil(deficit / pSize);
            const estCost = packs * (Number(obj.ing.packCost) || 0);
            const prov = groups[obj.ing.provider] ? obj.ing.provider : 'super';
            groups[prov].push({ name: `${obj.ing.name} (${packs} paq.)`, buy: deficit, unit: obj.ing.unit, estCost });
          }
        });
        const totals = {
          super: groups.super.reduce((a, b) => a + b.estCost, 0),
          mercado: groups.mercado.reduce((a, b) => a + b.estCost, 0),
          empaques: groups.empaques.reduce((a, b) => a + b.estCost, 0),
        };
        totals.all = totals.super + totals.mercado + totals.empaques;
        return { groups, totals, plannedProd };
      }
      function renderSmartShoppingList() {
        const horizon = document.getElementById('shopHorizon').value || 'today';
        const data = buildSmartShoppingData(horizon);
        document.getElementById('smartShopSummary').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Súper</div><div class="s-val">${money(data.totals.super)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Mercado</div><div class="s-val">${money(data.totals.mercado)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Empaques</div><div class="s-val">${money(data.totals.empaques)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Total estimado</div><div class="s-val" style="color:var(--vino);">${money(data.totals.all)}</div></div>
        `;
        const labels = { super: 'Súper (lácteos, pan y abarrotes)', mercado: 'Mercado (chiles, ajo y especias)', empaques: 'Empaques (vasos Jaguar, tapas, etiquetas)' };
        const htmlGroups = Object.keys(labels).map(k => {
          const arr = data.groups[k];
          if (!arr.length) return `<div class="card-tight text-xs muted" style="background:var(--surface-2); border-radius:10px;"><strong>${labels[k]}:</strong> Todo cubierto con tu stock actual.</div>`;
          return `
            <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:12px; border:1px solid var(--border);">
              <div class="row-between"><strong class="text-sm">${labels[k]}</strong><strong style="color:var(--vino);">${money(data.totals[k])}</strong></div>
              ${arr.map(it => `<div class="row-between text-xs"><span>• ${esc(it.name)}</span><span><strong>${it.buy} ${esc(it.unit)}</strong> · est. ${money(it.estCost)}</span></div>`).join('')}
            </div>
          `;
        }).join('');
        document.getElementById('smartShopGroups').innerHTML = htmlGroups;
      }
      document.getElementById('shopHorizon').addEventListener('change', renderSmartShoppingList);
      document.getElementById('btnCopySmartShop').addEventListener('click', () => {
        const horizon = document.getElementById('shopHorizon').value || 'today';
        const data = buildSmartShoppingData(horizon);
        const lines = ['🛒 *LISTA DE COMPRAS — DIPS DE DOÑA CONCHY*', ''];
        const names = { super: '🏪 SÚPER', mercado: '🌶️ MERCADO', empaques: '📦 EMPAQUES' };
        Object.keys(names).forEach(k => {
          if (data.groups[k].length) {
            lines.push(`*${names[k]}* (est. ${money(data.totals[k])}):`);
            data.groups[k].forEach(it => lines.push(`• ${it.name}: ${it.buy} ${it.unit} (${money(it.estCost)})`));
            lines.push('');
          }
        });
        lines.push(`💰 *Total estimado:* ${money(data.totals.all)}`);
        copyText(lines.join('\n'), 'Lista de compras copiada para WhatsApp');
      });
      function renderWasteView() {
        document.getElementById('wDate').value = document.getElementById('wDate').value || state.activeDate;
        const wm = computeWeeklyWasteStats();
        const alertEl = document.getElementById('waste5PctAlert');
        alertEl.classList.toggle('hidden', wm.pct <= 5);
        if (wm.pct > 5) alertEl.innerHTML = `<span><strong>Alerta de merma (&gt;5%):</strong> Tu merma semanal es de <strong>${wm.pct.toFixed(1)}%</strong> (${money(wm.cost)}). Revisa cantidades de producción o rotación.</span>`;
        document.getElementById('wasteKpiCards').innerHTML = `
          <div class="card-tight"><div class="text-xs muted">Merma semanal (%)</div><div class="fw-bold" style="font-size:22px; color:${wm.pct > 5 ? 'var(--danger)' : 'var(--ok)'};">${wm.pct.toFixed(1)}%</div></div>
          <div class="card-tight"><div class="text-xs muted">Costo merma (7 días)</div><div class="fw-bold" style="font-size:22px; color:var(--danger);">${money(wm.cost)}</div></div>
          <div class="card-tight"><div class="text-xs muted">Piezas eq. 250g mermadas</div><div class="fw-bold" style="font-size:22px;">${wm.wasteEq250}</div></div>
        `;
        const reasonLabels = { no_vendido: 'Producto no vendido', derrame: 'Derrame / accidente', prueba: 'Pruebas / degustación', otro: 'Otro' };
        const list = (state.waste || []).slice().sort((a, b) => b.date.localeCompare(a.date));
        document.getElementById('wasteList').innerHTML = list.length === 0
          ? `<div class="text-sm muted">No hay mermas registradas.</div>`
          : list.map(w => {
            const fName = (DISPLAY_FLAVORS.find(f => f.id === w.flavor) || {}).name || w.flavor;
            const sName = (SIZES.find(s => s.id === w.size) || {}).label || w.size;
            const cost = (Number(w.qty) || 0) * unitCost(w.flavor, w.size);
            return `
              <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
                <div>
                  <div class="fw-bold text-sm">${esc(w.date)} · ${w.qty}× ${esc(fName)} (${esc(sName)})</div>
                  <div class="text-xs muted">${esc(reasonLabels[w.reason] || w.reason)}${w.note ? ' — ' + esc(w.note) : ''}</div>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <strong style="color:var(--danger);">−${money(cost)}</strong>
                  <button type="button" class="btn btn-xs btn-outline" data-del-waste="${esc(w.id)}">Borrar</button>
                </div>
              </div>
            `;
          }).join('');
      }
      document.getElementById('invSubStock').addEventListener('click', () => { state.invSubMode = 'stock'; saveState(); renderInventoryHub(); });
      document.getElementById('invSubShop').addEventListener('click', () => { state.invSubMode = 'shop'; saveState(); renderInventoryHub(); });
      document.getElementById('invSubWaste').addEventListener('click', () => { state.invSubMode = 'waste'; saveState(); renderInventoryHub(); });
      document.getElementById('btnAddWaste').addEventListener('click', () => {
        const date = document.getElementById('wDate').value || state.activeDate;
        const flavor = document.getElementById('wFlavor').value;
        const size = document.getElementById('wSize').value;
        const qty = Math.max(1, parseInt(document.getElementById('wQty').value, 10) || 1);
        const reason = document.getElementById('wReason').value;
        const note = document.getElementById('wNote').value.trim();
        pushUndo();
        state.waste.push({ id: 'w-' + Date.now(), date, flavor, size, qty, reason, note });
        document.getElementById('wNote').value = '';
        saveState(); renderInventoryHub(); renderNavBadges(); toast('Merma registrada');
      });
      document.getElementById('wasteList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-waste]'); if (!b) return;
        pushUndo();
        state.waste = state.waste.filter(w => w.id !== b.dataset.delWaste);
        saveState(); renderInventoryHub(); renderNavBadges(); toast('Merma eliminada');
      });
      // ---- 3. PRONÓSTICO DE DEMANDA + 11. BITÁCORA DEL NEGOCIO ----
      function renderSeasonForecast() {
        const s = state.season;
        const prod = computeProductionFromOrders(s.orders || []);
        const maxP = Math.max(1, parseInt(s.maxPieces, 10) || 1);
        const remaining = Math.max(0, maxP - prod.cups.total);
        const el = document.getElementById('seasonForecastLine');
        if (!el) return;
        if (remaining === 0) {
          el.textContent = 'Proyección de cupo: El cupo ya está al 100%.';
          return;
        }
        // Estimate daily booking pace from last 7 days or season orders
        const recentStats = gatherRangeStats(7, 0);
        const avgDailyPieces = Math.max(2, Math.round((recentStats.pieces || prod.cups.total || 8) / 7));
        const daysToFill = Math.ceil(remaining / avgDailyPieces);
        const estFillDate = addDaysISO(todayISO(), daysToFill);
        el.innerHTML = `<strong>Proyección de temporada:</strong> Al ritmo actual (~${avgDailyPieces} pzas/día), los ${remaining} lugares restantes se llenarían aprox. el <strong>${estFillDate}</strong> (cierre configurado: ${s.deadline || '—'}).`;
      }
      function renderHistorialHub() {
        const mode = state.histSubMode || 'stats';
        document.getElementById('histSubStats').classList.toggle('active', mode === 'stats');
        document.getElementById('histSubForecast').classList.toggle('active', mode === 'forecast');
        document.getElementById('histSubJournal').classList.toggle('active', mode === 'journal');
        document.getElementById('histSubAdv').classList.toggle('active', mode === 'adv');
        document.getElementById('histSubExec').classList.toggle('active', mode === 'exec');
        document.getElementById('panelHistStats').classList.toggle('hidden', mode !== 'stats');
        document.getElementById('panelHistForecast').classList.toggle('hidden', mode !== 'forecast');
        document.getElementById('panelHistJournal').classList.toggle('hidden', mode !== 'journal');
        document.getElementById('panelHistAdv').classList.toggle('hidden', mode !== 'adv');
        document.getElementById('panelHistExec').classList.toggle('hidden', mode !== 'exec');
        if (mode === 'stats') renderHistorial();
        else if (mode === 'forecast') renderDemandForecast();
        else if (mode === 'journal') renderJournalView();
        else if (mode === 'adv') renderAdvancedAnalytics();
        else if (mode === 'exec') renderExecAndHeatMap();
      }
      function renderDemandForecast() {
        const dates = Object.keys(state.days || {}).filter(d => {
          const p = computeDayCombined(state.days[d]);
          return p.cups.total > 0;
        });
        const flavorSum = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        let activeDays = Math.max(1, dates.length);
        dates.forEach(d => {
          const p = computeDayCombined(state.days[d]);
          DISPLAY_FLAVORS.forEach(f => { flavorSum[f.id] += p.flavors[f.id].labels; });
        });
        const tmrwISO = addDaysISO(todayISO(), 1);
        document.getElementById('forecastTmrwDate').textContent = tmrwISO;
        document.getElementById('forecastBasisBadge').textContent = `Base: ${dates.length} día(s) con ventas`;
        const renderRows = (mult) => DISPLAY_FLAVORS.map(f => {
          const avg = (flavorSum[f.id] / activeDays) * mult;
          const est = Math.max(1, Math.round(avg));
          const sug = Math.max(est, Math.ceil(avg * 1.15));
          return `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
              <div><strong class="text-sm">${f.name}</strong><div class="text-xs muted">Estimado: ~${est} pza(s)</div></div>
              <div style="text-align:right;"><span class="badge st-en_preparacion">Sugerido: ${sug} pza(s)</span><div class="text-xs muted">${fmtLiters(sug * 0.25)}</div></div>
            </div>
          `;
        }).join('');
        document.getElementById('forecastTomorrowBody').innerHTML = renderRows(1);
        document.getElementById('forecastWeekendBody').innerHTML = renderRows(2.4);
        const s = state.season;
        const sp = computeProductionFromOrders(s.orders || []);
        const rem = Math.max(0, (parseInt(s.maxPieces, 10) || 60) - sp.cups.total);
        const totalDaily = Math.max(3, Math.round(Object.values(flavorSum).reduce((a, b) => a + b, 0) / activeDays));
        const fillDate = addDaysISO(todayISO(), Math.ceil(rem / totalDaily));
        document.getElementById('forecastSeasonBox').innerHTML = `<span><strong>${esc(s.name)}:</strong> ${sp.cups.total}/${s.maxPieces} piezas apartadas. Al ritmo de ~${totalDaily} pzas/día, el cupo se llenaría alrededor del <strong>${fillDate}</strong>.</span>`;
      }
      function renderJournalView() {
        const jDateEl = document.getElementById('journalDate');
        if (!jDateEl.value) jDateEl.value = state.activeDate;
        const dStr = jDateEl.value;
        const entry = state.journal[dStr] || { weather: 'soleado', event: '', worked: '', didntWork: '' };
        document.getElementById('journalWeather').value = entry.weather || 'soleado';
        document.getElementById('journalEvent').value = entry.event || '';
        document.getElementById('journalWorked').value = entry.worked || '';
        document.getElementById('journalDidnt').value = entry.didntWork || '';
        // Cross-reference weather with actual sales
        const wNames = { soleado: 'Soleado', calor: 'Calor extremo', nublado: 'Nublado', lluvia: 'Lluvia', norte: 'Norte / Viento' };
        const byWeather = {};
        Object.entries(state.journal || {}).forEach(([dt, j]) => {
          const p = state.days[dt] ? computeDayCombined(state.days[dt]) : { totalRevenue: 0, cups: { total: 0 } };
          const w = j.weather || 'soleado';
          if (!byWeather[w]) byWeather[w] = { days: 0, rev: 0, pieces: 0 };
          byWeather[w].days += 1; byWeather[w].rev += p.totalRevenue; byWeather[w].pieces += p.cups.total;
        });
        const wEntries = Object.entries(byWeather);
        document.getElementById('journalPatternsGrid').innerHTML = wEntries.length === 0
          ? `<div class="text-xs muted">Guarda notas con el clima para ver patrones de ventas.</div>`
          : wEntries.map(([w, st]) => `
            <div class="stat-pill">
              <div class="s-lbl">${wNames[w] || w} (${st.days} d)</div>
              <div class="s-val" style="color:var(--vino);">${money(st.rev / st.days)}/día</div>
              <div class="text-xs muted">Prom. ${Math.round(st.pieces / st.days)} pzas/día</div>
            </div>
          `).join('');
        const hist = Object.entries(state.journal || {}).sort((a, b) => b[0].localeCompare(a[0]));
        document.getElementById('journalHistoryList').innerHTML = hist.length === 0
          ? `<div class="text-sm muted">Aún no hay entradas en la bitácora.</div>`
          : hist.map(([dt, j]) => {
            const p = state.days[dt] ? computeDayCombined(state.days[dt]) : { totalRevenue: 0, cups: { total: 0 } };
            return `
              <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:12px;">
                <div class="row-between">
                  <div><strong>${esc(dt)}</strong> <span class="weather-pill">${wNames[j.weather] || j.weather}</span> ${j.event ? `<span class="badge st-en_preparacion">${esc(j.event)}</span>` : ''}</div>
                  <strong style="color:var(--vino);">${money(p.totalRevenue)} · ${p.cups.total} pzas</strong>
                </div>
                ${j.worked ? `<div class="text-xs"><strong>Funcionó:</strong> ${esc(j.worked)}</div>` : ''}
                ${j.didntWork ? `<div class="text-xs muted"><strong>Mejorar:</strong> ${esc(j.didntWork)}</div>` : ''}
              </div>
            `;
          }).join('');
      }
      document.getElementById('histSubStats').addEventListener('click', () => { state.histSubMode = 'stats'; saveState(); renderHistorialHub(); });
      document.getElementById('histSubForecast').addEventListener('click', () => { state.histSubMode = 'forecast'; saveState(); renderHistorialHub(); });
      document.getElementById('histSubJournal').addEventListener('click', () => { state.histSubMode = 'journal'; saveState(); renderHistorialHub(); });
      document.getElementById('journalDate').addEventListener('change', renderJournalView);
      document.getElementById('btnSaveJournal').addEventListener('click', () => {
        const dt = document.getElementById('journalDate').value || state.activeDate;
        pushUndo();
        state.journal[dt] = {
          weather: document.getElementById('journalWeather').value,
          event: document.getElementById('journalEvent').value.trim(),
          worked: document.getElementById('journalWorked').value.trim(),
          didntWork: document.getElementById('journalDidnt').value.trim(),
        };
        saveState(); renderJournalView(); toast('Bitácora guardada');
      });
      // ---- 7. CONTROL DE RUTA Y GASOLINA + RENTABILIDAD POR ZONA ----
      function renderRouteGasAndZones() {
        const stops = getOrderedRouteStops().filter(o => o.zone !== 'Recoge en Chenkú');
        const estKm = stops.length > 0 ? Number((stops.length * 4.2).toFixed(1)) : 0;
        const log = state.routeLogs[state.activeDate] || { km: estKm };
        const gc = state.gasConfig || { pricePerLiter: 24.5, kmPerLiter: 32 };
        document.getElementById('gasKmInput').value = log.km !== undefined ? log.km : estKm;
        document.getElementById('gasPriceInput').value = gc.pricePerLiter;
        document.getElementById('gasKmLInput').value = gc.kmPerLiter;
        const km = Number(log.km || 0);
        const gasCost = (km / Math.max(1, gc.kmPerLiter)) * gc.pricePerLiter;
        const perStop = stops.length > 0 ? gasCost / stops.length : 0;
        document.getElementById('routeGasPerOrderBadge').textContent = `Costo/entrega: ${moneyDec(perStop)}`;
        document.getElementById('routeGasKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Gasolina de hoy</div><div class="s-val" style="color:var(--danger);">${moneyDec(gasCost)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Entregas a domicilio</div><div class="s-val">${stops.length}</div></div>
          <div class="stat-pill"><div class="s-lbl">Costo reparto / pedido</div><div class="s-val">${moneyDec(perStop)}</div></div>
        `;
        // Zone profitability across all saved days
        const zones = {
          'Mérida (envío)': { count: 0, rev: 0, cost: 0, ship: 0, gas: 0 },
          'Fuera de periférico / Caucel': { count: 0, rev: 0, cost: 0, ship: 0, gas: 0 },
          'Recoge en Chenkú': { count: 0, rev: 0, cost: 0, ship: 0, gas: 0 },
        };
        Object.entries(state.days || {}).forEach(([dt, day]) => {
          const ords = day.orders || [];
          const delivOrds = ords.filter(o => o.zone !== 'Recoge en Chenkú');
          const dKm = (state.routeLogs[dt] && state.routeLogs[dt].km) || (delivOrds.length * 4.2);
          const dGas = (dKm / Math.max(1, gc.kmPerLiter)) * gc.pricePerLiter;
          ords.forEach(o => {
            const zKey = zones[o.zone] ? o.zone : 'Mérida (envío)';
            const m = orderMetrics(o);
            zones[zKey].count += 1; zones[zKey].rev += m.rev; zones[zKey].cost += m.cost; zones[zKey].ship += (m.shippingFee || 0);
            if (o.zone !== 'Recoge en Chenkú' && delivOrds.length > 0) {
              const weight = o.zone === 'Fuera de periférico / Caucel' ? 1.45 : 1.0;
              zones[zKey].gas += (dGas / delivOrds.length) * weight;
            }
          });
        });
        document.getElementById('zoneProfitTableBody').innerHTML = Object.entries(zones).map(([zName, z]) => {
          const net = z.rev - z.cost - z.gas;
          return `<tr>
            <td class="fw-bold">${esc(zName)}</td><td>${z.count}</td><td>${money(z.rev)}</td>
            <td>${money(z.cost)}</td><td>${money(z.ship)}</td><td style="color:var(--danger);">${moneyDec(z.gas)}</td>
            <td class="fw-bold" style="color:${net >= 0 ? 'var(--ok)' : 'var(--danger)'};">${money(net)}</td>
          </tr>`;
        }).join('');
      }
      document.getElementById('btnSaveRouteGas').addEventListener('click', () => {
        pushUndo();
        const km = Math.max(0, parseFloat(document.getElementById('gasKmInput').value) || 0);
        const pricePerLiter = Math.max(1, parseFloat(document.getElementById('gasPriceInput').value) || 24.5);
        const kmPerLiter = Math.max(5, parseFloat(document.getElementById('gasKmLInput').value) || 32);
        state.gasConfig = { pricePerLiter, kmPerLiter };
        state.routeLogs[state.activeDate] = { km, gasCost: (km / kmPerLiter) * pricePerLiter };
        saveState(); renderRouteGasAndZones(); toast('Ruta y gasolina guardadas');
      });
      // ---- 8. PRECIOS POR ZONA Y ENVÍO + HISTORIAL ----
      function renderShippingRulesAndHistory() {
        const sr = state.shippingRules || { meridaFee: 35, outerFee: 55 };
        document.getElementById('shipMeridaFee').value = sr.meridaFee;
        document.getElementById('shipOuterFee').value = sr.outerFee;
        const hist = (state.priceHistory || []).slice().reverse();
        renderSeasonalPricesList();
        document.getElementById('priceHistoryBody').innerHTML = hist.length === 0
          ? `<tr><td colspan="5" class="muted">Sin cambios registrados.</td></tr>`
          : hist.map(h => `<tr><td>${esc(h.date)}</td><td class="fw-bold">${esc(h.field)}</td><td>${esc(h.oldVal)}</td><td style="color:var(--vino); font-weight:700;">${esc(h.newVal)}</td><td class="text-xs muted">${esc(h.note || '')}</td></tr>`).join('');
      }
      document.getElementById('btnSaveShippingRules').addEventListener('click', () => {
        const newM = Math.max(0, parseFloat(document.getElementById('shipMeridaFee').value) || 0);
        const newO = Math.max(0, parseFloat(document.getElementById('shipOuterFee').value) || 0);
        const note = document.getElementById('shipChangeNote').value.trim();
        pushUndo();
        const oldM = state.shippingRules.meridaFee, oldO = state.shippingRules.outerFee;
        if (newM !== oldM) state.priceHistory.push({ date: todayISO(), field: 'Envío Mérida (<3 pzas)', oldVal: money(oldM), newVal: money(newM), note });
        if (newO !== oldO) state.priceHistory.push({ date: todayISO(), field: 'Envío Fuera / Caucel (<4 pzas)', oldVal: money(oldO), newVal: money(newO), note });
        state.shippingRules.meridaFee = newM; state.shippingRules.outerFee = newO;
        document.getElementById('shipChangeNote').value = '';
        saveState(); renderShippingRulesAndHistory(); toast('Tarifas de envío guardadas');
      });
      // ---- 5. LEALTAD Y REFERIDOS + 6. ENCUESTAS POST-ENTREGA ----
      function getClientRefCode(c) {
        const clean = (c.name || 'CLI').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '').slice(0, 4) || 'DIP';
        const tail = String(c.phone || '00').replace(/\D/g, '').slice(-2) || '99';
        return `CONCHY-${clean}${tail}`;
      }
      function renderClientsHub() {
        const mode = state.cliSubMode || 'dir';
        document.getElementById('cliSubDir').classList.toggle('active', mode === 'dir');
        document.getElementById('cliSubSurveys').classList.toggle('active', mode === 'surveys');
        document.getElementById('cliSubTpl').classList.toggle('active', mode === 'tpl');
        document.getElementById('panelCliDir').classList.toggle('hidden', mode !== 'dir');
        document.getElementById('panelCliSurveys').classList.toggle('hidden', mode !== 'surveys');
        document.getElementById('panelCliTpl').classList.toggle('hidden', mode !== 'tpl');
        if (mode === 'tpl') { renderTemplatesEditor(); return; }
        if (mode === 'dir') {
          const lc = state.loyaltyConfig;
          document.getElementById('loyStampsGoal').value = lc.stampsGoal;
          document.getElementById('loyRefBenefit').value = lc.referrerBenefit;
          document.getElementById('loyNewBenefit').value = lc.referredBenefit;
          const refs = state.referrals || [];
          document.getElementById('referralsLog').textContent = refs.length
            ? `Referidos registrados (${refs.length}): ` + refs.slice(-3).map(r => `${r.referredName} (código ${r.code})`).join(' · ')
            : 'Aún no hay códigos de referido aplicados.';
          renderClientsWithLoyalty();
        } else {
          renderSurveysView();
        }
      }
      function renderClientsWithLoyalty() {
        const q = (document.getElementById('clientSearch').value || '').trim().toLowerCase();
        let list = buildClientDirectory();
        if (state.filterInactiveClients) list = list.filter(c => c.inactive);
        if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || (c.colonia || '').toLowerCase().includes(q) || (c.phone || '').includes(q));
        document.getElementById('btnFilterInactive').className = state.filterInactiveClients ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-outline';
        const el = document.getElementById('clientsList');
        if (list.length === 0) { el.innerHTML = `<div class="card text-sm muted">No se encontraron clientes con ese filtro.</div>`; return; }
        const goal = Math.max(2, parseInt(state.loyaltyConfig.stampsGoal, 10) || 6);
        el.innerHTML = list.map(c => {
          const hasPhone = String(c.phone || '').replace(/\D/g, '').length >= 7;
          const claimed = state.loyaltyRewardsClaimed[c.key] || 0;
          const availStamps = Math.max(0, c.orderCount - claimed * goal);
          const readyReward = availStamps >= goal;
          const refCode = getClientRefCode(c);
          const dots = Array.from({ length: goal }, (_, i) => `<span class="stamp-dot ${i < Math.min(goal, availStamps) ? 'filled' : ''}">${i + 1}</span>`).join('');
          const msg = `¡Hola ${c.name}! 😃 Le saludamos de Dips de Doña Conchy. Esta semana tenemos dips frescos (${c.favorite} y los demás sabores) con envío gratis en Mérida desde 3 piezas 🧄🌶️ ¡Para servirle!`;
          const refMsg = `¡Hola ${c.name}! 🎉 Tu código de referido en Dips de Doña Conchy es *${refCode}*. Compártelo con un amigo: si pide con tu código, tú ganas (${state.loyaltyConfig.referrerBenefit}) y tu amigo gana (${state.loyaltyConfig.referredBenefit}) 😃`;
          const svMsg = `¡Hola ${c.name}! 😃 Gracias por pedir en Dips de Doña Conchy. ¿Nos regalas 10 segs? 1) ¿Sabor favorito? 2) Calificación 1-5 ⭐ 3) ¿Volverías a pedir? ¡Gracias!`;
          return `
            <div class="card stack-sm" style="${c.inactive ? 'border-color:var(--warn);' : ''}">
              <div class="row-between">
                <div><div class="fw-bold">${esc(c.name)}</div><div class="text-xs muted">${esc(c.colonia || c.zone)} · ${esc(c.phone || 'Sin número')}</div></div>
                ${c.inactive ? `<span class="badge st-pendiente">${c.daysAgo} días sin pedir</span>` : `<span class="badge st-entregado">Activo</span>`}
              </div>
              <div class="row-between text-xs" style="background:var(--surface-2); padding:8px 10px; border-radius:10px;">
                <span>Pedidos: <strong>${c.orderCount}</strong></span>
                <span>Total: <strong style="color:var(--vino);">${money(c.totalSpent)}</strong></span>
                <span>Favorito: <strong>${esc(c.favorite)}</strong></span>
              </div>
              <!-- Stamp card & Referral -->
              <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:10px; border:1px solid var(--border);">
                <div class="row-between text-xs">
                  <strong>Tarjeta de sellos (${Math.min(goal, availStamps)}/${goal})</strong>
                  ${readyReward ? `<button type="button" class="btn btn-xs btn-ok" data-claim-reward="${esc(c.key)}">Canjear dip 250g gratis</button>` : `<span class="muted">Canjeados: ${claimed}</span>`}
                </div>
                <div class="stamp-row">${dots}</div>
                <div class="row-between text-xs">
                  <span>Referido: <strong>${esc(refCode)}</strong></span>
                  <div style="display:flex; gap:4px;">
                    <button type="button" class="btn btn-xs btn-outline" data-copy-ref="${esc(refCode)}">Copiar</button>
                    ${hasPhone ? `<a href="${waLink(c.phone, refMsg)}" target="_blank" rel="noopener" class="btn btn-xs btn-outline">Enviar código WA</a>` : ''}
                  </div>
                </div>
              </div>
              <div class="field"><label>Nota libre</label><input type="text" class="input" style="min-height:36px; font-size:12px;" placeholder="Preferencias del cliente..." value="${esc(c.note)}" data-act="client-note" data-key="${esc(c.key)}" /></div>
              <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
                ${hasPhone ? `<a href="${waLink(c.phone, svMsg)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">Encuesta WA</a>` : ''}
                ${hasPhone ? `<a href="${waLink(c.phone, msg)}" target="_blank" rel="noopener" class="btn btn-sm btn-wa">${c.inactive ? 'Reactivar WA' : 'WhatsApp'}</a>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('cliSubDir').addEventListener('click', () => { state.cliSubMode = 'dir'; saveState(); renderClientsHub(); });
      document.getElementById('cliSubSurveys').addEventListener('click', () => { state.cliSubMode = 'surveys'; saveState(); renderClientsHub(); });
      document.getElementById('btnSaveLoyaltyCfg').addEventListener('click', () => {
        pushUndo();
        state.loyaltyConfig.stampsGoal = Math.max(2, parseInt(document.getElementById('loyStampsGoal').value, 10) || 6);
        state.loyaltyConfig.referrerBenefit = document.getElementById('loyRefBenefit').value.trim() || '$25 desc.';
        state.loyaltyConfig.referredBenefit = document.getElementById('loyNewBenefit').value.trim() || '$25 desc.';
        saveState(); renderClientsHub(); toast('Programa de lealtad actualizado');
      });
      document.getElementById('btnRegisterReferral').addEventListener('click', () => {
        const code = document.getElementById('refUseCode').value.trim().toUpperCase();
        const referredName = document.getElementById('refNewClientName').value.trim();
        if (!code || !referredName) { toast('Ingresa código y nombre del nuevo cliente'); return; }
        pushUndo();
        state.referrals.push({ id: 'ref-' + Date.now(), code, referredName, date: todayISO() });
        document.getElementById('refUseCode').value = ''; document.getElementById('refNewClientName').value = '';
        saveState(); renderClientsHub(); toast(`Referido aplicado para ${referredName}`);
      });
      document.getElementById('clientsList').addEventListener('click', (e) => {
        const claim = e.target.closest('button[data-claim-reward]');
        if (claim) {
          pushUndo();
          const k = claim.dataset.claimReward;
          state.loyaltyRewardsClaimed[k] = (state.loyaltyRewardsClaimed[k] || 0) + 1;
          saveState(); renderClientsHub(); toast('Dip 250 g gratis canjeado');
          return;
        }
        const cp = e.target.closest('button[data-copy-ref]');
        if (cp) copyText(cp.dataset.copyRef, 'Código de referido copiado');
      });
      function renderSurveysView() {
        const list = state.surveys || [];
        document.getElementById('surveyFlavorCards').innerHTML = DISPLAY_FLAVORS.map(f => {
          const items = list.filter(s => s.favoriteFlavor === f.id);
          const avg = items.length ? (items.reduce((a, b) => a + Number(b.rating || 0), 0) / items.length).toFixed(1) : '—';
          const reord = items.length ? Math.round((items.filter(s => s.wouldReorder).length / items.length) * 100) + '%' : '—';
          return `<div class="stat-pill"><div class="s-lbl">${f.name}</div><div class="s-val" style="color:var(--vino);">${avg} / 5</div><div class="text-xs muted">${items.length} resp. · Recompra ${reord}</div></div>`;
        }).join('');
        document.getElementById('surveysList').innerHTML = list.length === 0
          ? `<div class="text-sm muted">Aún no hay respuestas registradas.</div>`
          : list.slice().reverse().map(s => {
            const fName = (DISPLAY_FLAVORS.find(f => f.id === s.favoriteFlavor) || {}).name || s.favoriteFlavor;
            return `
              <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
                <div>
                  <div class="fw-bold text-sm">${esc(s.client)} · <span style="color:var(--gold-dark);">${s.rating}/5</span> · Favorito: ${esc(fName)}</div>
                  <div class="text-xs muted">${esc(s.date)} · ${s.wouldReorder ? 'Sí volvería a pedir' : 'No por ahora'}${s.comment ? ' — "' + esc(s.comment) + '"' : ''}</div>
                </div>
                <button type="button" class="btn btn-xs btn-outline" data-del-survey="${esc(s.id)}">Borrar</button>
              </div>
            `;
          }).join('');
      }
      document.getElementById('btnAddSurvey').addEventListener('click', () => {
        const client = document.getElementById('svClient').value.trim() || 'Cliente';
        const favoriteFlavor = document.getElementById('svFlavor').value;
        const rating = parseInt(document.getElementById('svRating').value, 10) || 5;
        const wouldReorder = document.getElementById('svReorder').value === 'si';
        const comment = document.getElementById('svComment').value.trim();
        pushUndo();
        state.surveys.push({ id: 'sv-' + Date.now(), date: todayISO(), client, favoriteFlavor, rating, wouldReorder, comment });
        document.getElementById('svClient').value = ''; document.getElementById('svComment').value = '';
        saveState(); renderSurveysView(); toast('Encuesta guardada');
      });
      document.getElementById('surveysList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-survey]'); if (!b) return;
        pushUndo();
        state.surveys = state.surveys.filter(s => s.id !== b.dataset.delSurvey);
        saveState(); renderSurveysView(); toast('Encuesta eliminada');
      });
      // ---- 9. MODO PUESTO / FERIA (POS RÁPIDO) ----
      let posCart = []; // [{ key, label, flavor, size, isCombo, price, qty }]
      let posPayMethod = 'Efectivo';
      function getPosSalesForDay(dStr) {
        const d = getDay(dStr);
        return d.orders.filter(o=>o.id.startsWith('pos-') && o.status==='pagado').map(o=>{
          const m=orderMetrics(o);
          return {id:o.id,time:o.time,summary:describeOrderItems(o),payment:o.payment,total:m.rev,pieces:m.cups};
        });
      }
      function posTotal() {
        const matrix=emptyMatrix();
        let combo=0;
        for(const it of posCart) {
          if(it.isCombo)combo+=it.qty;
          else matrix[it.flavor][it.size]+=it.qty;
        }
        return orderMetrics({combo,matrix,zone:'Recoge en Chenkú',date:state.activeDate}).rev;
      }
      function renderPosOverlay() {
        document.querySelector('#btnPosCombo span:last-child').textContent=money(listPrice('combo'))+' · Incluye pan tostado';
        document.getElementById('posFlavorButtons').innerHTML = DISPLAY_FLAVORS.map(f => `
          <div style="display:grid; grid-template-columns:110px 1fr 1fr 1fr; gap:6px; align-items:center;">
            <div class="fw-bold text-sm" style="display:flex; align-items:center; gap:6px;"><span class="flavor-dot" style="background:${f.color};"></span>${f.name}</div>
            <button type="button" class="pos-btn" data-pos-f="${f.id}" data-pos-s="s250"><span>250 g</span><span class="text-xs muted">${money(listPrice("s250"))}</span></button>
            <button type="button" class="pos-btn" data-pos-f="${f.id}" data-pos-s="s500"><span>1/2 kg</span><span class="text-xs muted">${money(listPrice("s500"))}</span></button>
            <button type="button" class="pos-btn" data-pos-f="${f.id}" data-pos-s="s1000"><span>1 kg</span><span class="text-xs muted">${money(listPrice("s1000"))}</span></button>
          </div>
        `).join('');
        renderPosCart();
      }
      function addPosItem(item) {
        const ex = posCart.find(x => x.key === item.key);
        if (ex) ex.qty += 1;
        else posCart.push({ ...item, qty: 1 });
        renderPosCart();
      }
      function renderPosCart() {
        const total = posTotal();
        document.getElementById('posTotalDisplay').textContent = money(total);
        document.getElementById('posCartList').innerHTML = posCart.length === 0
          ? `<div class="text-sm muted" style="text-align:center; padding:18px 0;">Toca un sabor para agregar al ticket.</div>`
          : posCart.map((it, idx) => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; padding:8px 10px;">
              <div><div class="fw-bold text-sm">${esc(it.label)}</div><div class="text-xs muted">${money(it.price)} c/u</div></div>
              <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="btn btn-xs btn-outline" data-pc-idx="${idx}" data-pc-d="-1">−</button>
                <strong style="min-width:20px; text-align:center;">${it.qty}</strong>
                <button type="button" class="btn btn-xs btn-outline" data-pc-idx="${idx}" data-pc-d="1">+</button>
                <strong style="min-width:52px; text-align:right; color:var(--vino);">${money(it.price * it.qty)}</strong>
              </div>
            </div>
          `).join('');
        updatePosChange();
      }
      function updatePosChange() {
        const total = posTotal();
        const rec = parseFloat(document.getElementById('posReceived').value) || 0;
        const diff = rec - total;
        const box = document.getElementById('posChangeBox');
        if (total === 0) { box.className = 'alert alert-info'; box.textContent = 'Cambio a devolver: $0'; }
        else if (rec === 0) { box.className = 'alert alert-info'; box.textContent = `Total: ${money(total)} · Ingresa el monto recibido`; }
        else if (diff < 0) { box.className = 'alert alert-danger'; box.textContent = `Faltan ${money(Math.abs(diff))}`; }
        else { box.className = 'alert alert-ok'; box.textContent = `Cambio a devolver: ${money(diff)}`; }
      }
      function renderPosCorte() {
        const sales = getPosSalesForDay(state.activeDate);
        document.getElementById('posCorteDate').textContent = state.activeDate;
        const totalRev = sales.reduce((a, s) => a + s.total, 0);
        const cashRev = sales.filter(s => s.payment === 'Efectivo').reduce((a, s) => a + s.total, 0);
        const transRev = sales.filter(s => s.payment === 'Transferencia').reduce((a, s) => a + s.total, 0);
        const totalPcs = sales.reduce((a, s) => a + s.pieces, 0);
        document.getElementById('posCorteKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Ventas puesto</div><div class="s-val">${sales.length}</div></div>
          <div class="stat-pill"><div class="s-lbl">Total cobrado</div><div class="s-val" style="color:var(--vino);">${money(totalRev)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Efectivo caja</div><div class="s-val" style="color:var(--ok);">${money(cashRev)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Transferencia</div><div class="s-val">${money(transRev)}</div></div>
        `;
        document.getElementById('posCorteBreakdown').innerHTML = `<div class="text-xs muted">Total de vasos vendidos en puesto hoy: <strong>${totalPcs}</strong></div>`;
        document.getElementById('posSalesList').innerHTML = sales.length === 0
          ? `<div class="text-sm muted">Aún no hay ventas de puesto registradas hoy.</div>`
          : sales.slice().reverse().map(s => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
              <div><div class="fw-bold text-sm">${esc(s.time)} · ${esc(s.summary)}</div><div class="text-xs muted">${esc(s.payment)} · ${s.pieces} vaso(s)</div></div>
              <strong style="color:var(--vino);">${money(s.total)}</strong>
            </div>
          `).join('');
      }
      document.getElementById('btnOpenPos').addEventListener('click', () => {
        document.getElementById('posMainPanel').classList.remove('hidden');
        document.getElementById('posCortePanel').classList.add('hidden');
        document.getElementById('posOverlay').classList.remove('hidden');
        renderPosOverlay();
      });
      document.getElementById('btnExitPos').addEventListener('click', () => {
        document.getElementById('posOverlay').classList.add('hidden');
        renderCurrentView();
      });
      document.getElementById('btnPosCombo').addEventListener('click', () => {
        addPosItem({ key: 'combo', label: 'Kilo Combinado (4×250g)', isCombo: true, price: listPrice("combo") });
      });
      document.getElementById('posFlavorButtons').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-pos-f]'); if (!b) return;
        const f = DISPLAY_FLAVORS.find(x => x.id === b.dataset.posF);
        const s = SIZES.find(x => x.id === b.dataset.posS);
        addPosItem({ key: `${f.id}_${s.id}`, label: `${f.name} ${s.label}`, flavor: f.id, size: s.id, isCombo: false, price: listPrice(s.id) });
      });
      document.getElementById('posCartList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-pc-idx]'); if (!b) return;
        const idx = Number(b.dataset.pcIdx), d = Number(b.dataset.pcD);
        posCart[idx].qty += d;
        if (posCart[idx].qty <= 0) posCart.splice(idx, 1);
        renderPosCart();
      });
      document.getElementById('btnPosClearCart').addEventListener('click', () => { posCart = []; document.getElementById('posReceived').value = ''; renderPosCart(); });
      document.getElementById('posPayCash').addEventListener('click', () => {
        posPayMethod = 'Efectivo';
        document.getElementById('posPayCash').classList.add('active'); document.getElementById('posPayTransfer').classList.remove('active');
        document.getElementById('posCashWrap').classList.remove('hidden');
      });
      document.getElementById('posPayTransfer').addEventListener('click', () => {
        posPayMethod = 'Transferencia';
        document.getElementById('posPayTransfer').classList.add('active'); document.getElementById('posPayCash').classList.remove('active');
        document.getElementById('posCashWrap').classList.add('hidden');
      });
      document.getElementById('posReceived').addEventListener('input', updatePosChange);
      document.getElementById('posQuickBills').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-bill]'); if (!b) return;
        const total = posTotal();
        document.getElementById('posReceived').value = b.dataset.bill === 'exact' ? total : Number(b.dataset.bill);
        updatePosChange();
      });
      document.getElementById('btnPosCompleteSale').addEventListener('click', () => {
        if (!posCart.length) { toast('Agrega al menos un dip al ticket'); return; }
        if (posPayMethod==='Efectivo' && Number(document.getElementById('posReceived').value)<posTotal()) {
          toast('Falta efectivo. Ingresa el monto recibido o toca Exacto.');return;
        }
        pushUndo();
        const total = posTotal();
        const matrix = emptyMatrix();
        let combo = 0;
        posCart.forEach(it => {
          if (it.isCombo) { combo += it.qty; }
          else { matrix[it.flavor][it.size] += it.qty; }
        });
        const now = new Date();
        const timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        const posOrder = {
          id: 'pos-' + Date.now(), date: state.activeDate, client: 'Venta Puesto / Feria', phone: '',
          colonia: 'Puesto', address: '', time: timeStr, zone: 'Recoge en Chenkú',
          payment: posPayMethod, deposit: 0, status: 'pagado', combo, matrix,
        };
        getDay(state.activeDate).orders.push(posOrder);
        takeStock(posOrder);
        posCart = []; document.getElementById('posReceived').value = '';
        saveState(); renderPosCart(); toast(`Venta registrada (${money(total)})`);
      });
      document.getElementById('btnPosCorteToggle').addEventListener('click', () => {
        document.getElementById('posMainPanel').classList.add('hidden');
        document.getElementById('posCortePanel').classList.remove('hidden');
        renderPosCorte();
      });
      document.getElementById('btnPosBackToSale').addEventListener('click', () => {
        document.getElementById('posCortePanel').classList.add('hidden');
        document.getElementById('posMainPanel').classList.remove('hidden');
      });
      document.getElementById('btnCopyPosCorte').addEventListener('click', () => {
        const sales = getPosSalesForDay(state.activeDate);
        const total = sales.reduce((a, s) => a + s.total, 0);
        const cash = sales.filter(s => s.payment === 'Efectivo').reduce((a, s) => a + s.total, 0);
        const trans = sales.filter(s => s.payment === 'Transferencia').reduce((a, s) => a + s.total, 0);
        const pcs = sales.reduce((a, s) => a + s.pieces, 0);
        copyText(`🧾 *CORTE DEL PUESTO — ${state.activeDate}*\nVentas: ${sales.length} (${pcs} vasos)\n💵 Efectivo: ${money(cash)}\n📲 Transferencia: ${money(trans)}\n💰 *Total:* ${money(total)}`, 'Corte del puesto copiado');
      });
      document.getElementById('btnPrintPosCorte').addEventListener('click', () => {
        const sales = getPosSalesForDay(state.activeDate);
        const total = sales.reduce((a, s) => a + s.total, 0);
        const rows = sales.map(s => `<tr><td>${esc(s.time)}</td><td>${esc(s.summary)}</td><td>${esc(s.payment)}</td><td>${money(s.total)}</td></tr>`).join('');
        printCustomMarkup(`<h2>Corte del Puesto — Dips de Doña Conchy (${state.activeDate})</h2><p><strong>Total: ${money(total)}</strong> (${sales.length} ventas)</p><table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6"><thead><tr><th>Hora</th><th>Detalle</th><th>Pago</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>`);
      });
      // ---- 10. CATÁLOGO PÚBLICO CONECTADO + GENERADOR QR 100% OFFLINE ----
      function encodeQRMatrix(text) {
        window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
        const qr = window.qrcode(0, 'M');
        qr.addData(text); qr.make();
        const n = qr.getModuleCount();
        return Array.from({length:n},(_,r) => Array.from({length:n},(_,c) => qr.isDark(r,c)));
      }
      function drawQRToCanvas(canvas, text) {
        const M = encodeQRMatrix(text);
        canvas.width = canvas.height = Math.max(360,canvas.width);
        const N = M.length;
        const quiet = 4;
        const scale = Math.floor(canvas.width / (N + quiet * 2));
        const totalPx = (N + quiet * 2) * scale;
        const off = Math.floor((canvas.width - totalPx) / 2);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#2B1E1A';
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (M[r][c]) ctx.fillRect(off + (c + quiet) * scale, off + (r + quiet) * scale, scale, scale);
          }
        }
      }
      function buildCatalogWhatsAppText() {
        const avail = state.flavorAvailability || { ajo: true, xcatik: true, chipotle: true, queso: true };
        const flavorLines = DISPLAY_FLAVORS.map(f => `${avail[f.id] ? '✅' : '⛔ Agotado hoy'} *${f.name}*`).join('\n');
        return [
          '🥣 *DIPS DE DOÑA CONCHY*',
          '¡Hecho con amor para ti! · De mi familia para tu familia 💛',
          '',
          '*Sabores disponibles hoy:*',
          flavorLines,
          '',
          '*Precios (todos incluyen pan tostado 🥖):*',
          '• 250 g: $50',
          '• 1/2 kg: $100',
          '• 1 kg: $200',
          '⭐ *Kilo combinado surtido (4 sabores): $200*',
          '',
          '🛵 *Envío GRATIS* en Mérida desde 3 piezas ($150). Fuera de periférico / Caucel mínimo 4 piezas.',
          '📍 Chenkú, Mérida · Lun–Dom 8:00 am – 10:00 pm',
          '📲 Pedidos por WhatsApp: __DISPLAY__',
        ].join('\n');
      }
      function renderCatalogView() {
        const avail = state.flavorAvailability || { ajo: true, xcatik: true, chipotle: true, queso: true };
        document.getElementById('catalogAvailToggles').innerHTML = DISPLAY_FLAVORS.map(f => `
          <button type="button" class="btn ${avail[f.id] ? 'btn-ok' : 'btn-danger'}" data-toggle-avail="${f.id}">
            ${f.name}: ${avail[f.id] ? 'Disponible' : 'Agotado hoy'}
          </button>
        `).join('');
        const descMap = {
          ajo: 'Cremoso con ajo fresco, ideal para botana.',
          xcatik: 'Chile xcatik amarillo yucateco tatemado (no habanero).',
          chipotle: 'Toque ahumado y cremoso de chipotle.',
          queso: 'Coronado con queso de bola rallado.',
        };
        document.getElementById('publicCatalogFlavors').innerHTML = DISPLAY_FLAVORS.map(f => `
          <div class="catalog-flavor-card ${avail[f.id] ? '' : 'sold-out'}">
            <div class="row-between">
              <strong style="display:flex; align-items:center; gap:6px;"><span class="flavor-dot" style="background:${f.color};"></span>${f.name}</strong>
              <span class="badge ${avail[f.id] ? 'st-entregado' : 'st-pendiente'}">${avail[f.id] ? 'Disponible' : 'Agotado hoy'}</span>
            </div>
            <div class="text-xs muted">${descMap[f.id]}</div>
          </div>
        `).join('');
        const waUrl = 'https://wa.me/52__PHONE__?text=' + encodeURIComponent('¡Hola! 😃 Quiero hacer un pedido de Dips de Doña Conchy.');
        document.getElementById('btnPublicCatalogWaOrder').href = waUrl;
        drawQRToCanvas(document.getElementById('qrCanvas'), 'https://wa.me/52__PHONE__');
      }
      document.getElementById('catalogAvailToggles').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-toggle-avail]'); if (!b) return;
        const fid = b.dataset.toggleAvail;
        state.flavorAvailability[fid] = !state.flavorAvailability[fid];
        saveState(); renderCatalogView(); toast('Disponibilidad actualizada');
      });
      document.getElementById('btnCopyCatalogWA').addEventListener('click', () => {
        copyText(buildCatalogWhatsAppText(), 'Catálogo público copiado para WhatsApp');
      });
      document.getElementById('btnDownloadQR').addEventListener('click', () => {
        const canvas = document.getElementById('qrCanvas');
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'qr_dips_dona_conchy___PHONE__.png';
        if (window.DipsAndroid) return window.DipsAndroid.save(a.download,a.href.split(',')[1]);
        a.click();
        toast('QR descargado en PNG');
      });
      document.getElementById('btnPrintQRSheet').addEventListener('click', () => {
        const dataUrl = document.getElementById('qrCanvas').toDataURL('image/png');
        const cards = Array.from({ length: 12 }, () => `
          <div style="border:1.5px dashed #C59B43; border-radius:10px; padding:8px; text-align:center;">
            <img src="${dataUrl}" style="width:110px; height:110px;" />
            <div style="font-weight:800; font-size:11px; color:#5C1A28;">Dips de Doña Conchy</div>
            <div style="font-size:9px;">Pide por WA: __DISPLAY__ · Chenkú, Mérida</div>
          </div>
        `).join('');
        printCustomMarkup(`<div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">${cards}</div>`);
      });
      // Private pickup address save & load in backup modal
      document.getElementById('btnSavePickupAddr').addEventListener('click', () => {
        state.privatePickupAddress = document.getElementById('inputPrivatePickupAddr').value.trim();
        saveState(); toast('Dirección privada de recogida guardada');
      });
      document.getElementById('btnOpenBackup').addEventListener('click', () => {
        const inp = document.getElementById('inputPrivatePickupAddr');
        if (inp) inp.value = state.privatePickupAddress || '';
      });
      // =========================================================================
      // V6 MODULES: LOTES+QC, PROVEEDORES, FLUJO+AHORRO, AYUDANTE, FACTURACIÓN,
      //             ROLES+AUDITORÍA, RECORDATORIOS 7D, ANÁLISIS AVANZADO,
      //             KIOSCO COCINA, VOZ Y ACCESIBILIDAD
      // =========================================================================
      function roleLabel(r) {
        return r === 'produccion' ? 'Producción' : (r === 'repartidor' ? 'Repartidor' : 'Dueño');
      }
      function logAudit(text) {
        if (!Array.isArray(state.auditLog)) state.auditLog = [];
        const now = new Date();
        const ts = todayISO() + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        state.auditLog.unshift({ at: ts, role: roleLabel(state.activeRole), text });
        if (state.auditLog.length > 60) state.auditLog = state.auditLog.slice(0, 60);
      }
      function applyRolePermissions() {
        const r = state.activeRole || 'dueno';
        const limited=r!=='dueno' && Boolean(state.pin || state.rolePins.dueno);
        const restricted=['btnOpenBackup','btnExportCSV','btnOpenPos','btnOpenHelp','btnOpenDriverMode','btnOpenKitchen','btnOpenNotif','btnUndo','btnSilentAlerts'];
        for(const id of restricted)document.getElementById(id).classList.toggle('hidden',limited);
        document.querySelector('.global-search-wrap').classList.toggle('hidden',limited);
        document.getElementById('changeProfile').classList.toggle('hidden',!limited);
        const badge = document.getElementById('activeRoleBadge');
        if (badge) badge.textContent = roleLabel(r);
        const sel = document.getElementById('selectActiveRole');
        if (sel) sel.value = r;
        const allowed = permitted();
        document.querySelectorAll('#mobileBottomNav .mb-tab').forEach(tab => tab.classList.toggle('hidden',!allowed.includes(tab.dataset.mbview) && !(tab.dataset.mbview==='ruta' && allowed.includes('calendario'))));
        document.querySelectorAll('#mainNav .nav-tab').forEach(tab => {
          tab.classList.toggle('hidden', !allowed.includes(tab.dataset.view) && !(tab.dataset.view==='ruta' && allowed.includes('calendario')));
        });
        if (!allowed.includes(state.activeView)) {
          switchView(allowed[0]);
        }
      }
      function applyHighContrast() {
        const hc = !!state.highContrast;
        document.body.classList.toggle('high-contrast', hc);
        const btn = document.getElementById('btnHighContrast');
        if (btn) btn.setAttribute('aria-pressed', hc ? 'true' : 'false');
      }
      document.getElementById('btnHighContrast').addEventListener('click', () => {
        state.highContrast = !state.highContrast;
        applyHighContrast(); saveState();
        toast(state.highContrast ? 'Modo alto contraste activado' : 'Modo alto contraste desactivado');
      });
      document.getElementById('selectActiveRole').addEventListener('change', (e) => {
        if(state.pin || state.rolePins.dueno){
          e.target.value=state.activeRole;document.getElementById('btnLockNow').click();return;
        }
        state.activeRole = e.target.value;
        applyRolePermissions();
        logAudit(`Cambio manual a perfil ${roleLabel(state.activeRole)}`);
        saveState(); toast(`Perfil activo: ${roleLabel(state.activeRole)}`);
      });
      document.getElementById('btnSaveRolePins').addEventListener('click', () => {
        const d = document.getElementById('pinDueno').value.trim();
        const pr = document.getElementById('pinProd').value.trim();
        const rp = document.getElementById('pinRep').value.trim();
        for (const v of [d, pr, rp]) {
          if (v && !/^\d{4}$/.test(v)) { toast('Cada PIN debe tener exactamente 4 dígitos'); return; }
        }
        if((pr || rp) && !d){toast('Primero establece el PIN de dueño.');return;}
        const pins=[d,pr,rp].filter(Boolean);
        if(new Set(pins).size!==pins.length){toast('Usa un PIN distinto para cada perfil.');return;}
        state.rolePins = { dueno: d, produccion: pr, repartidor: rp };
        state.pin = d;
        logAudit('Actualización de PINs por perfil');
        saveState(); renderAuditModalSection(); toast('PINs por rol guardados');
      });
      document.getElementById('btnLockNow').addEventListener('click', () => {
        const rp = state.rolePins || {};
        if (!state.pin && !rp.dueno) {
          toast('Primero configura el PIN de dueño'); return;
        }
        document.getElementById('backupModal').classList.add('hidden');
        document.getElementById('pinPromptText').textContent = 'Ingresa tu PIN de 4 dígitos (Dueño, Producción o Repartidor)';
        document.getElementById('pinOverlay').classList.remove('hidden');
      });
      function renderAuditModalSection() {
        const rp = state.rolePins || {};
        document.getElementById('pinDueno').value = rp.dueno || state.pin || '';
        document.getElementById('pinProd').value = rp.produccion || '';
        document.getElementById('pinRep').value = rp.repartidor || '';
        document.getElementById('selectActiveRole').value = state.activeRole || 'dueno';
        const logs = state.auditLog || [];
        document.getElementById('auditLogList').innerHTML = logs.length === 0
          ? `<div class="text-xs muted">Sin movimientos registrados.</div>`
          : logs.slice(0, 15).map(l => `<div class="text-xs"><strong>[${esc(l.role)}]</strong> ${esc(l.at)} — ${esc(l.text)}</div>`).join('');
      }
      document.getElementById('btnOpenBackup').addEventListener('click', renderAuditModalSection);
      // ---- 1. LOTES Y CADUCIDAD (FIFO) + 2. CONTROL DE CALIDAD ----
      let pendingLotPhotoData = '';
      function daysUntil(dateISO) {
        const a = new Date(todayISO() + 'T00:00:00');
        const b = new Date(dateISO + 'T00:00:00');
        return Math.round((b - a) / 86400000);
      }
      function getExpiringSoonLots() {
        return (state.lots || []).filter(l => l.status === 'activo' && l.remLiters > 0 && daysUntil(l.expiry) <= 3);
      }
      function renderLotsAndQC() {
        document.getElementById('lotDate').value = document.getElementById('lotDate').value || state.activeDate;
        const soon = getExpiringSoonLots();
        const alertEl = document.getElementById('lotExpiryAlertBox');
        alertEl.classList.toggle('hidden', soon.length === 0);
        if (soon.length > 0) {
          alertEl.innerHTML = `<span><strong>Lotes por caducar (≤3 días):</strong> ${soon.map(l => `${esc(l.id)} (vence ${l.expiry})`).join(', ')}. Prioriza su salida o regístralos como baja.</span>`;
        }
        // QC summary by flavor
        document.getElementById('qcFlavorSummary').innerHTML = DISPLAY_FLAVORS.map(f => {
          const flots = (state.lots || []).filter(l => l.flavor === f.id);
          const avgPass = flots.length
            ? Math.round((flots.reduce((a, l) => {
                const q = l.qc || {};
                const ok = [q.flavor, q.texture, q.salt, q.pres].filter(Boolean).length;
                return a + (ok / 4) * 100;
              }, 0)) / flots.length)
            : 100;
          const activeL = flots.filter(l => l.status === 'activo').reduce((a, l) => a + (Number(l.remLiters) || 0), 0);
          return `<div class="stat-pill"><div class="s-lbl">${f.name}</div><div class="s-val" style="color:var(--vino);">${avgPass}% QC</div><div class="text-xs muted">${flots.length} lote(s) · ${fmtLiters(activeL)} disp.</div></div>`;
        }).join('');
        const list = (state.lots || []).slice().sort((a, b) => a.date.localeCompare(b.date));
        document.getElementById('lotsList').innerHTML = list.length === 0
          ? `<div class="text-sm muted">No hay lotes registrados.</div>`
          : list.map(l => {
            const fName = (DISPLAY_FLAVORS.find(f => f.id === l.flavor) || {}).name || l.flavor;
            const dLeft = daysUntil(l.expiry);
            const warnCls = l.status === 'activo' && dLeft <= 3 ? 'border-color:var(--danger); background:var(--danger-bg);' : 'background:var(--surface-2);';
            const q = l.qc || {};
            const qcScore = [q.flavor, q.texture, q.salt, q.pres].filter(Boolean).length;
            return `
              <div class="row-between card-tight" style="border-radius:12px; border:1px solid var(--border); ${warnCls}">
                <div style="display:flex; gap:10px; align-items:center;">
                  ${l.photo ? `<img src="${l.photo}" alt="Foto lote ${esc(l.id)}" class="qc-thumb" />` : ''}
                  <div>
                    <div class="fw-bold text-sm">${esc(l.id)} · ${esc(fName)} <span class="badge ${l.status === 'activo' ? (dLeft <= 3 ? 'st-pendiente' : 'st-entregado') : ''}">${esc(l.status)}</span></div>
                    <div class="text-xs muted">Elab: ${esc(l.date)} · Caduca: <strong>${esc(l.expiry)}</strong> (${dLeft >= 0 ? dLeft + ' días' : 'Vencido'}) · Temp: ${l.tempC}°C · QC: ${qcScore}/4</div>
                    <div class="text-xs fw-bold">Disponible: ${fmtLiters(l.remLiters)} / ${fmtLiters(l.initialLiters)}</div>
                  </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${l.status === 'activo' && l.remLiters > 0 ? `<button type="button" class="btn btn-xs btn-danger" data-expire-lot="${esc(l.id)}">Baja por caducidad</button>` : ''}
                  <button type="button" class="btn btn-xs btn-outline" data-del-lot="${esc(l.id)}">Borrar</button>
                </div>
              </div>
            `;
          }).join('');
      }
      document.getElementById('invSubLots').addEventListener('click', () => { state.invSubMode = 'lots'; saveState(); renderInventoryHub(); });
      document.getElementById('invSubSupp').addEventListener('click', () => { state.invSubMode = 'supp'; saveState(); renderInventoryHub(); });
      document.getElementById('lotPhotoInput').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) { pendingLotPhotoData = ''; return; }
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            const scale = Math.min(1, 220 / Math.max(img.width, img.height));
            c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            pendingLotPhotoData = c.toDataURL('image/jpeg', 0.65);
            toast('Foto del lote lista para guardar');
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
      document.getElementById('btnAddLot').addEventListener('click', () => {
        const date = document.getElementById('lotDate').value || state.activeDate;
        const flavor = document.getElementById('lotFlavor').value;
        const lit = Math.max(0.25, parseFloat(document.getElementById('lotLiters').value) || 1);
        const tempC = parseFloat(document.getElementById('lotTemp').value) || 4;
        const qc = {
          flavor: document.getElementById('qcFlavor').checked,
          texture: document.getElementById('qcTexture').checked,
          salt: document.getElementById('qcSalt').checked,
          pres: document.getElementById('qcPres').checked,
        };
        pushUndo();
        const code = `LOTE-${date.replace(/-/g, '')}-${flavor.slice(0, 2).toUpperCase()}-${(state.lots.length + 1)}`;
        state.lots.push({ id: code, date, expiry: addDaysISO(date, 14), flavor, initialLiters: lit, remLiters: lit, tempC, qc, photo: pendingLotPhotoData, status: 'activo' });
        pendingLotPhotoData = ''; document.getElementById('lotPhotoInput').value = '';
        logAudit(`Lote creado: ${code} (${lit} L)`);
        saveState(); renderInventoryHub(); renderNavBadges(); toast(`Lote ${code} registrado (caduca en 14 días)`);
      });
      document.getElementById('lotsList').addEventListener('click', (e) => {
        const expBtn = e.target.closest('button[data-expire-lot]');
        if (expBtn) {
          const lot = state.lots.find(l => l.id === expBtn.dataset.expireLot); if (!lot) return;
          pushUndo();
          const lostCups250 = Math.max(1, Math.round(lot.remLiters / 0.25));
          state.waste.push({ id: 'w-exp-' + Date.now(), date: todayISO(), flavor: lot.flavor, size: 's250', qty: lostCups250, reason: 'no_vendido', note: `Baja por caducidad (${lot.id})` });
          lot.remLiters = 0; lot.status = 'caducado';
          logAudit(`Baja por caducidad: ${lot.id} (${lostCups250} eq. 250g)`);
          saveState(); renderInventoryHub(); renderNavBadges(); toast('Baja por caducidad registrada en Mermas');
          return;
        }
        const delBtn = e.target.closest('button[data-del-lot]');
        if (delBtn) {
          pushUndo();
          state.lots = state.lots.filter(l => l.id !== delBtn.dataset.delLot);
          saveState(); renderInventoryHub(); toast('Lote eliminado');
        }
      });
      // ---- 3. PROVEEDORES Y PRECIOS HISTÓRICOS ----
      function getSpikedSuppliers() {
        return (state.suppliers || []).filter(s => {
          const h = s.history || [];
          if (h.length < 2) return false;
          const prev = Number(h[h.length - 2].price) || 0;
          const curr = Number(h[h.length - 1].price) || 0;
          return prev > 0 && ((curr - prev) / prev) * 100 > 10;
        });
      }
      function renderSuppliersView() {
        const spikes = getSpikedSuppliers();
        const alertEl = document.getElementById('suppSpikeAlert');
        alertEl.classList.toggle('hidden', spikes.length === 0);
        if (spikes.length > 0) {
          alertEl.innerHTML = `<span><strong>Alerta de alza (&gt;10%):</strong> ${spikes.map(s => `${esc(s.product)} en ${esc(s.supplier)} (${moneyDec(s.price)})`).join(' · ')}</span>`;
        }
        // Comparator grouped by normalized product name
        const byProd = {};
        (state.suppliers || []).forEach(s => {
          const k = s.product.trim().toLowerCase();
          if (!byProd[k]) byProd[k] = [];
          byProd[k].push(s);
        });
        document.getElementById('suppComparatorList').innerHTML = Object.values(byProd).map(arr => {
          const sorted = arr.slice().sort((a, b) => a.price - b.price);
          const best = sorted[0], worst = sorted[sorted.length - 1];
          const diff = worst.price - best.price;
          return `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
              <div>
                <div class="fw-bold text-sm">${esc(best.product)}</div>
                <div class="text-xs muted">Conviene en: <strong style="color:var(--ok);">${esc(best.supplier)} (${moneyDec(best.price)})</strong>${sorted.length > 1 ? ` · Más caro: ${esc(worst.supplier)} (${moneyDec(worst.price)})` : ''}</div>
              </div>
              ${diff > 0 ? `<span class="badge st-entregado">Ahorras ${moneyDec(diff)}</span>` : `<span class="badge">1 proveedor</span>`}
            </div>
          `;
        }).join('') || `<div class="text-sm muted">Agrega precios de proveedores para comparar.</div>`;
        document.getElementById('suppDirectoryList').innerHTML = (state.suppliers || []).map(s => {
          const h = s.history || [];
          const prev = h.length >= 2 ? Number(h[h.length - 2].price) : s.price;
          const pct = prev > 0 ? ((s.price - prev) / prev) * 100 : 0;
          return `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; ${pct > 10 ? 'border:1px solid var(--danger);' : ''}">
              <div>
                <div class="fw-bold text-sm">${esc(s.supplier)} — ${esc(s.product)}</div>
                <div class="text-xs muted">Historial: ${h.map(x => `${x.date}: ${moneyDec(x.price)}`).join(' → ')}</div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <strong style="color:var(--vino);">${moneyDec(s.price)}</strong>
                ${pct > 10 ? `<span class="badge st-pendiente">+${pct.toFixed(0)}%</span>` : ''}
                <button type="button" class="btn btn-xs btn-outline" data-del-sup="${esc(s.id)}">Borrar</button>
              </div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('btnSaveSupplierPrice').addEventListener('click', () => {
        const supplier = document.getElementById('supName').value.trim();
        const product = document.getElementById('supProduct').value.trim();
        const price = parseFloat(document.getElementById('supPrice').value);
        if (!supplier || !product || isNaN(price) || price <= 0) { toast('Completa proveedor, insumo y precio'); return; }
        pushUndo();
        const existing = state.suppliers.find(s => s.supplier.toLowerCase() === supplier.toLowerCase() && s.product.toLowerCase() === product.toLowerCase());
        if (existing) {
          existing.price = price;
          existing.history.push({ date: todayISO(), price });
        } else {
          state.suppliers.push({ id: 'sup-' + Date.now(), supplier, product, price, history: [{ date: todayISO(), price }] });
        }
        document.getElementById('supProduct').value = ''; document.getElementById('supPrice').value = '';
        logAudit(`Precio proveedor: ${supplier} — ${product} (${moneyDec(price)})`);
        saveState(); renderSuppliersView(); renderNavBadges(); toast('Precio de proveedor guardado');
      });
      document.getElementById('suppDirectoryList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-sup]'); if (!b) return;
        pushUndo();
        state.suppliers = state.suppliers.filter(s => s.id !== b.dataset.delSup);
        saveState(); renderSuppliersView(); toast('Registro eliminado');
      });
      // ---- 4. FLUJO DE EFECTIVO, CUENTAS Y AHORRO ----
      function renderCashFlowView() {
        const cf = state.cashFlow;
        document.getElementById('cfCashHand').value = cf.cashHand || 0;
        document.getElementById('cfBank').value = cf.bank || 0;
        document.getElementById('cfPendingTrans').value = cf.pendingTransfers || 0;
        document.getElementById('cfFixed30').value = state.fixedExpenses || 0;
        let receivable = 0;
        Object.values(state.days || {}).forEach(day => {
          (day.orders || []).forEach(o => { if (o.status !== 'pagado') receivable += orderMetrics(o).balance; });
        });
        const payableOpen = (state.payables || []).filter(p => !p.paid).reduce((a, p) => a + (Number(p.amount) || 0), 0);
        const totalLiquid = (Number(cf.cashHand) || 0) + (Number(cf.bank) || 0);
        document.getElementById('cashFlowKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Disponible (Caja+Banco)</div><div class="s-val" style="color:var(--ok);">${money(totalLiquid)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Transf. por confirmar</div><div class="s-val">${money(cf.pendingTransfers)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Por cobrar (clientes)</div><div class="s-val" style="color:var(--info);">${money(receivable)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Por pagar (cuentas)</div><div class="s-val" style="color:var(--danger);">${money(payableOpen)}</div></div>
        `;
        const stats30 = gatherRangeStats(30, 0);
        const estNet30 = stats30.profit - (Number(state.fixedExpenses) || 0);
        const projEnd = totalLiquid + (Number(cf.pendingTransfers) || 0) + receivable - payableOpen + Math.max(0, estNet30);
        document.getElementById('cfProj30Box').innerHTML = `<span><strong>Proyección a 30 días:</strong> Saldo estimado <strong>${money(projEnd)}</strong> (considerando ganancia mensual actual ${money(stats30.profit)} menos gastos fijos ${money(state.fixedExpenses)}).</span>`;
        const sg = cf.savingsGoal || { name: 'Ahorro', target: 5000, saved: 0, weeks: 12 };
        document.getElementById('savGoalName').value = sg.name || '';
        document.getElementById('savGoalTarget').value = sg.target || 5000;
        document.getElementById('savGoalSaved').value = sg.saved || 0;
        document.getElementById('savGoalWeeks').value = sg.weeks || 12;
        const pct = Math.min(100, Math.round(((Number(sg.saved) || 0) / Math.max(1, Number(sg.target) || 1)) * 100));
        const rem = Math.max(0, (Number(sg.target) || 0) - (Number(sg.saved) || 0));
        const perWeek = Math.ceil(rem / Math.max(1, Number(sg.weeks) || 1));
        document.getElementById('savGoalBar').style.width = pct + '%';
        document.getElementById('savGoalText').textContent = `${pct}% completado (${money(sg.saved)} / ${money(sg.target)}) · Apartar ${money(perWeek)} por semana para lograrlo en ${sg.weeks} semana(s).`;
        document.getElementById('apDue').value = document.getElementById('apDue').value || addDaysISO(todayISO(), 7);
        document.getElementById('payablesList').innerHTML = (state.payables || []).length === 0
          ? `<div class="text-sm muted">Sin cuentas por pagar pendientes.</div>`
          : state.payables.map(p => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; ${p.paid ? 'opacity:0.6;' : ''}">
              <div><div class="fw-bold text-sm">${esc(p.concept)}</div><div class="text-xs muted">Vence: ${esc(p.due)} · ${p.paid ? 'Pagada' : 'Pendiente'}</div></div>
              <div style="display:flex; align-items:center; gap:6px;">
                <strong style="color:var(--danger);">${money(p.amount)}</strong>
                ${!p.paid ? `<button type="button" class="btn btn-xs btn-ok" data-pay-ap="${esc(p.id)}">Marcar pagada</button>` : ''}
                <button type="button" class="btn btn-xs btn-outline" data-del-ap="${esc(p.id)}">Borrar</button>
              </div>
            </div>
          `).join('');
      }
      document.getElementById('costSubCash').addEventListener('click', () => { state.costSubMode = 'cash'; saveState(); renderCostsHub(); });
      document.getElementById('costSubHelper').addEventListener('click', () => { state.costSubMode = 'helper'; saveState(); renderCostsHub(); });
      document.getElementById('costSubTax').addEventListener('click', () => { state.costSubMode = 'tax'; saveState(); renderCostsHub(); });
      document.getElementById('btnSaveCashBalances').addEventListener('click', () => {
        pushUndo();
        state.cashFlow.cashHand = Math.max(0, parseFloat(document.getElementById('cfCashHand').value) || 0);
        state.cashFlow.bank = Math.max(0, parseFloat(document.getElementById('cfBank').value) || 0);
        state.cashFlow.pendingTransfers = Math.max(0, parseFloat(document.getElementById('cfPendingTrans').value) || 0);
        state.fixedExpenses = Math.max(0, parseFloat(document.getElementById('cfFixed30').value) || 0);
        logAudit('Actualización de saldos de flujo de efectivo');
        saveState(); renderCashFlowView(); toast('Saldos y proyección actualizados');
      });
      document.getElementById('btnSaveSavingsGoal').addEventListener('click', () => {
        pushUndo();
        state.cashFlow.savingsGoal = {
          name: document.getElementById('savGoalName').value.trim() || 'Meta de ahorro',
          target: Math.max(100, parseFloat(document.getElementById('savGoalTarget').value) || 5000),
          saved: Math.max(0, parseFloat(document.getElementById('savGoalSaved').value) || 0),
          weeks: Math.max(1, parseInt(document.getElementById('savGoalWeeks').value, 10) || 12),
        };
        saveState(); renderCashFlowView(); toast('Meta de ahorro guardada');
      });
      document.getElementById('btnAddPayable').addEventListener('click', () => {
        const concept = document.getElementById('apConcept').value.trim();
        const amount = parseFloat(document.getElementById('apAmount').value) || 0;
        const due = document.getElementById('apDue').value || todayISO();
        if (!concept || amount <= 0) { toast('Ingresa concepto y monto'); return; }
        pushUndo();
        state.payables.push({ id: 'ap-' + Date.now(), concept, amount, due, paid: false });
        document.getElementById('apConcept').value = ''; document.getElementById('apAmount').value = '';
        saveState(); renderCashFlowView(); toast('Cuenta por pagar agregada');
      });
      document.getElementById('payablesList').addEventListener('click', (e) => {
        const pay = e.target.closest('button[data-pay-ap]');
        if (pay) {
          pushUndo();
          const it = state.payables.find(p => p.id === pay.dataset.payAp);
          if (it) { it.paid = true; logAudit(`Cuenta pagada: ${it.concept} (${money(it.amount)})`); }
          saveState(); renderCashFlowView(); toast('Cuenta marcada como pagada');
          return;
        }
        const del = e.target.closest('button[data-del-ap]');
        if (del) { pushUndo(); state.payables = state.payables.filter(p => p.id !== del.dataset.delAp); saveState(); renderCashFlowView(); }
      });
      // ---- 5. AYUDANTE Y PAGOS ----
      function renderHelperView() {
        document.getElementById('hpDate').value = document.getElementById('hpDate').value || state.activeDate;
        const weekStart = addDaysISO(todayISO(), -6);
        const weekLogs = (state.helperLogs || []).filter(h => h.date >= weekStart);
        const weekTotal = weekLogs.reduce((a, h) => a + h.qty * h.rate, 0);
        const weekPending = weekLogs.filter(h => !h.paid).reduce((a, h) => a + h.qty * h.rate, 0);
        document.getElementById('helperSummaryCards').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Total semana (7 días)</div><div class="s-val" style="color:var(--vino);">${money(weekTotal)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Pendiente de pagar</div><div class="s-val" style="color:var(--danger);">${money(weekPending)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Registros semana</div><div class="s-val">${weekLogs.length}</div></div>
        `;
        const all = (state.helperLogs || []).slice().sort((a, b) => b.date.localeCompare(a.date));
        document.getElementById('helperLogsList').innerHTML = all.length === 0
          ? `<div class="text-sm muted">Sin registros de ayudante aún.</div>`
          : all.map(h => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; ${h.paid ? 'opacity:0.65;' : ''}">
              <div>
                <div class="fw-bold text-sm">${esc(h.name)} · ${esc(h.date)} (${h.qty} ${esc(h.mode)} × ${money(h.rate)})</div>
                <div class="text-xs muted">${esc(h.note || 'Sin nota')} · ${h.paid ? 'Pagado' : 'Pendiente'}</div>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <strong style="color:var(--vino);">${money(h.qty * h.rate)}</strong>
                ${!h.paid ? `<button type="button" class="btn btn-xs btn-ok" data-pay-hp="${esc(h.id)}">Pagar</button>` : ''}
                <button type="button" class="btn btn-xs btn-outline" data-del-hp="${esc(h.id)}">Borrar</button>
              </div>
            </div>
          `).join('');
      }
      document.getElementById('btnAddHelperLog').addEventListener('click', () => {
        const name = document.getElementById('hpName').value.trim() || 'Ayudante';
        const date = document.getElementById('hpDate').value || state.activeDate;
        const mode = document.getElementById('hpMode').value;
        const qty = Math.max(0.5, parseFloat(document.getElementById('hpQty').value) || 1);
        const rate = Math.max(1, parseFloat(document.getElementById('hpRate').value) || 30);
        const note = document.getElementById('hpNote').value.trim();
        pushUndo();
        state.helperLogs.push({ id: 'hp-' + Date.now(), name, date, mode, qty, rate, note, paid: false });
        document.getElementById('hpNote').value = '';
        logAudit(`Registro ayudante: ${name} (${money(qty * rate)})`);
        saveState(); renderHelperView(); toast('Registro de ayudante guardado');
      });
      document.getElementById('helperLogsList').addEventListener('click', (e) => {
        const pay = e.target.closest('button[data-pay-hp]');
        if (pay) {
          pushUndo();
          const it = state.helperLogs.find(h => h.id === pay.dataset.payHp);
          if (it) { it.paid = true; logAudit(`Pago a ${it.name}: ${money(it.qty * it.rate)}`); }
          saveState(); renderHelperView(); toast('Pago marcado como liquidado');
          return;
        }
        const del = e.target.closest('button[data-del-hp]');
        if (del) { pushUndo(); state.helperLogs = state.helperLogs.filter(h => h.id !== del.dataset.delHp); saveState(); renderHelperView(); }
      });
      document.getElementById('btnPrintHelperCut').addEventListener('click', () => {
        const weekStart = addDaysISO(todayISO(), -6);
        const logs = (state.helperLogs || []).filter(h => h.date >= weekStart);
        const total = logs.reduce((a, h) => a + h.qty * h.rate, 0);
        const rows = logs.map(h => `<tr><td>${esc(h.date)}</td><td>${esc(h.name)}</td><td>${h.qty} ${esc(h.mode)} × ${money(h.rate)}</td><td>${h.paid ? 'Pagado' : 'Pendiente'}</td><td>${money(h.qty * h.rate)}</td></tr>`).join('');
        printCustomMarkup(`<h2>Corte de Pagos de Ayudante — Dips de Doña Conchy</h2><p>Semana desde ${weekStart} · <strong>Total: ${money(total)}</strong></p><table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6"><thead><tr><th>Fecha</th><th>Nombre</th><th>Detalle</th><th>Estado</th><th>Monto</th></tr></thead><tbody>${rows}</tbody></table>`);
      });
      // ---- 6. IMPUESTOS Y FACTURACIÓN (SIMPLE) ----
      function collectMonthTaxOrders(ym) {
        const out = [];
        Object.entries(state.days || {}).forEach(([dt, day]) => {
          if (dt.startsWith(ym)) {
            (day.orders || []).forEach(o => out.push({ date: dt, ord: o, rev: orderMetrics(o).rev }));
          }
        });
        return out.sort((a, b) => b.date.localeCompare(a.date));
      }
      function renderTaxView() {
        const ymEl = document.getElementById('taxMonthFilter');
        if (!ymEl.value) ymEl.value = todayISO().slice(0, 7);
        const ym = ymEl.value;
        const rows = collectMonthTaxOrders(ym);
        const fact = rows.filter(r => r.ord.invoiceable);
        const noFact = rows.filter(r => !r.ord.invoiceable);
        const factTotal = fact.reduce((a, r) => a + r.rev, 0);
        const noFactTotal = noFact.reduce((a, r) => a + r.rev, 0);
        const totalMes = factTotal + noFactTotal;
        const estIvaRef = factTotal - (factTotal / 1.16);
        document.getElementById('taxKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Total ventas mes</div><div class="s-val" style="color:var(--vino);">${money(totalMes)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Facturables (${fact.length})</div><div class="s-val" style="color:var(--info);">${money(factTotal)}</div></div>
          <div class="stat-pill"><div class="s-lbl">No facturables (${noFact.length})</div><div class="s-val">${money(noFactTotal)}</div></div>
          <div class="stat-pill"><div class="s-lbl">IVA ref. facturables</div><div class="s-val">${moneyDec(estIvaRef)}</div></div>
        `;
        document.getElementById('taxOrdersBody').innerHTML = rows.length === 0
          ? `<tr><td colspan="6" class="muted">Sin ventas registradas en ${esc(ym)}.</td></tr>`
          : rows.map(r => `
            <tr>
              <td>${esc(r.date)}</td>
              <td class="fw-bold">${esc(r.ord.client)}</td>
              <td class="text-xs">${esc(r.ord.rfc || '—')}</td>
              <td><span class="badge ${r.ord.invoiceable ? 'st-en_ruta' : ''}">${r.ord.invoiceable ? 'Facturable' : 'No facturable'}</span></td>
              <td class="fw-bold">${money(r.rev)}</td>
              <td><button type="button" class="btn btn-xs btn-outline" data-toggle-tax-dt="${esc(r.date)}" data-toggle-tax-id="${esc(r.ord.id)}">Cambiar</button></td>
            </tr>
          `).join('');
      }
      document.getElementById('taxMonthFilter').addEventListener('change', renderTaxView);
      document.getElementById('taxOrdersBody').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-toggle-tax-id]'); if (!b) return;
        const day = getDay(b.dataset.toggleTaxDt);
        const ord = (day.orders || []).find(o => o.id === b.dataset.toggleTaxId);
        if (!ord) return;
        pushUndo();
        ord.invoiceable = !ord.invoiceable;
        saveState(); renderTaxView(); toast('Estado de facturación actualizado');
      });
      document.getElementById('btnExportTaxCSV').addEventListener('click', () => {
        const ym = document.getElementById('taxMonthFilter').value || todayISO().slice(0, 7);
        const rows = collectMonthTaxOrders(ym);
        const lines = ['Fecha,Cliente,RFC_RazonSocial,Tipo,Pago,Total_MXN'];
        rows.forEach(r => lines.push(`${r.date},"${(r.ord.client || '').replace(/"/g, '""')}","${(r.ord.rfc || '').replace(/"/g, '""')}",${r.ord.invoiceable ? 'Facturable' : 'No facturable'},${r.ord.payment || ''},${r.rev}`));
        downloadFile(lines.join('\n'), `resumen_contador_${ym}.csv`, 'text/csv;charset=utf-8;');
        toast('Resumen CSV exportado para contador');
      });
      // ---- 8. CALENDARIO PRÓXIMOS 7 DÍAS Y RECORDATORIOS PROGRAMABLES ----
      function renderRemindersAnd7Days() {
        document.getElementById('remDate').value = document.getElementById('remDate').value || todayISO();
        const today = todayISO();
        const blocks = [];
        for (let i = 0; i < 7; i++) {
          const dt = addDaysISO(today, i);
          const dayOrders = (state.days[dt] && state.days[dt].orders) || [];
          const dayRems = (state.reminders || []).filter(r => r.date === dt);
          const dLabel = i === 0 ? `Hoy (${dt})` : (i === 1 ? `Mañana (${dt})` : dt);
          const prod = computeProductionFromOrders(dayOrders);
          blocks.push(`
            <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:12px; border:1px solid var(--border);">
              <div class="row-between">
                <strong class="text-sm">${esc(dLabel)}</strong>
                <span class="text-xs muted">${dayOrders.length} pedido(s) · ${prod.cups.total} pza(s) · ${money(prod.totalRevenue)}</span>
              </div>
              ${dayOrders.map(o => `<div class="text-xs">• <strong>Entrega ${esc(o.time || 's/hora')}</strong>: ${esc(o.client)} (${esc(o.colonia || o.zone)}) — ${money(orderMetrics(o).rev)}</div>`).join('')}
              ${dayRems.map(r => `
                <div class="row-between text-xs" style="background:var(--surface); padding:6px 8px; border-radius:8px; ${r.done ? 'opacity:0.55; text-decoration:line-through;' : ''}">
                  <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                    <input type="checkbox" ${r.done ? 'checked' : ''} data-toggle-rem="${esc(r.id)}" />
                    <strong>[${esc(r.cat)}]</strong> ${esc(r.time || '')} ${esc(r.text)}
                  </label>
                  <button type="button" class="btn btn-xs btn-outline" data-del-rem="${esc(r.id)}">Quitar</button>
                </div>
              `).join('')}
              ${dayOrders.length === 0 && dayRems.length === 0 ? `<div class="text-xs muted">Día libre de pedidos y recordatorios.</div>` : ''}
            </div>
          `);
        }
        document.getElementById('next7DaysAgenda').innerHTML = blocks.join('');
      }
      document.getElementById('calSubRem').addEventListener('click', () => { state.calSubMode = 'reminders'; saveState(); renderCalendar(); });
      document.getElementById('btnAddReminder').addEventListener('click', () => {
        const cat = document.getElementById('remCat').value;
        const date = document.getElementById('remDate').value || todayISO();
        const time = document.getElementById('remTime').value || '09:00';
        const text = document.getElementById('remText').value.trim() || cat;
        pushUndo();
        state.reminders.push({ id: 'rem-' + Date.now(), cat, date, time, text, done: false });
        document.getElementById('remText').value = '';
        saveState(); renderRemindersAnd7Days(); renderNavBadges(); toast('Recordatorio programado');
      });
      document.getElementById('next7DaysAgenda').addEventListener('change', (e) => {
        const cb = e.target.closest('input[data-toggle-rem]'); if (!cb) return;
        const r = state.reminders.find(x => x.id === cb.dataset.toggleRem);
        if (r) { r.done = cb.checked; saveState(); renderRemindersAnd7Days(); renderNavBadges(); }
      });
      document.getElementById('next7DaysAgenda').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-rem]'); if (!b) return;
        pushUndo();
        state.reminders = state.reminders.filter(x => x.id !== b.dataset.delRem);
        saveState(); renderRemindersAnd7Days(); renderNavBadges();
      });
      // ---- 9. ANÁLISIS AVANZADO ----
      function renderAdvancedAnalytics() {
        const allOrders = [];
        Object.entries(state.days || {}).forEach(([dt, day]) => {
          (day.orders || []).forEach(o => allOrders.push({ date: dt, ord: o, m: orderMetrics(o) }));
        });
        const dowNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        const dowCounts = [0, 0, 0, 0, 0, 0, 0];
        const hourCounts = {};
        const colMap = {};
        const chMap = {};
        let promoRev = 0, promoCnt = 0, noPromoRev = 0, noPromoCnt = 0;
        allOrders.forEach(({ date, ord, m }) => {
          const p = date.split('-').map(Number);
          const dow = new Date(p[0], p[1] - 1, p[2]).getDay();
          dowCounts[dow] += 1;
          if (ord.time) {
            const hh = ord.time.slice(0, 2) + ':00';
            hourCounts[hh] = (hourCounts[hh] || 0) + 1;
          }
          const col = (ord.colonia || ord.zone || 'Sin colonia').trim();
          if (!colMap[col]) colMap[col] = { orders: 0, rev: 0 };
          colMap[col].orders += 1; colMap[col].rev += m.rev;
          const ch = ord.channel || 'WhatsApp';
          if (!chMap[ch]) chMap[ch] = { orders: 0, clients: new Set(), rev: 0, profit: 0 };
          chMap[ch].orders += 1; chMap[ch].clients.add((ord.client || '').toLowerCase());
          chMap[ch].rev += m.rev; chMap[ch].profit += m.profit;
          if (m.discount > 0) { promoRev += m.rev; promoCnt += 1; }
          else { noPromoRev += m.rev; noPromoCnt += 1; }
        });
        const maxDow = Math.max(1, ...dowCounts);
        const bestDowIdx = dowCounts.indexOf(Math.max(...dowCounts));
        const peakHourEntry = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0];
        const topCol = Object.entries(colMap).sort((a, b) => b[1].rev - a[1].rev)[0];
        document.getElementById('advTopCards').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Día más fuerte</div><div class="s-val" style="color:var(--vino);">${dowNames[bestDowIdx]}</div><div class="text-xs muted">${dowCounts[bestDowIdx]} pedido(s)</div></div>
          <div class="stat-pill"><div class="s-lbl">Hora pico</div><div class="s-val">${peakHourEntry ? peakHourEntry[0] : '—'}</div><div class="text-xs muted">${peakHourEntry ? peakHourEntry[1] + ' pedido(s)' : 'Sin horas registradas'}</div></div>
          <div class="stat-pill"><div class="s-lbl">Colonia líder</div><div class="s-val" style="font-size:15px;">${topCol ? esc(topCol[0]) : '—'}</div><div class="text-xs muted">${topCol ? 'Ticket prom. ' + money(topCol[1].rev / topCol[1].orders) : ''}</div></div>
        `;
        document.getElementById('advWeekdayBars').innerHTML = dowNames.map((n, i) => `
          <div class="row-between text-xs" style="gap:8px;">
            <span style="min-width:32px; font-weight:700;">${n}</span>
            <div class="bar-track" style="flex:1; height:10px;"><div class="bar-fill" style="width:${Math.round((dowCounts[i] / maxDow) * 100)}%; background:var(--vino);"></div></div>
            <span style="min-width:24px; text-align:right;">${dowCounts[i]}</span>
          </div>
        `).join('');
        document.getElementById('advPeakHourBox').textContent = peakHourEntry
          ? `La hora con mayor demanda registrada es ${peakHourEntry[0]} (${peakHourEntry[1]} pedidos). Programa tus publicaciones 2 horas antes.`
          : 'Registra horarios en tus pedidos para detectar tu hora pico exacta.';
        const avgPromo = promoCnt ? promoRev / promoCnt : 0;
        const avgNoPromo = noPromoCnt ? noPromoRev / noPromoCnt : 0;
        document.getElementById('advPromoEffectBox').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Ticket promedio SIN promoción (${noPromoCnt})</div><div class="s-val">${money(avgNoPromo)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Ticket promedio CON promoción (${promoCnt})</div><div class="s-val" style="color:var(--vino);">${money(avgPromo)}</div></div>
          <div class="text-xs muted">${promoCnt === 0 ? 'Activa una promoción en Costos y Promos para medir el comparativo real antes vs. durante.' : `Diferencia de ticket durante promo: ${avgPromo >= avgNoPromo ? '+' : ''}${money(avgPromo - avgNoPromo)}.`}</div>
        `;
        document.getElementById('advColoniasBody').innerHTML = Object.entries(colMap).sort((a, b) => b[1].rev - a[1].rev).slice(0, 8).map(([col, v]) => `
          <tr><td class="fw-bold">${esc(col)}</td><td>${v.orders}</td><td>${money(v.rev)}</td><td>${money(v.rev / v.orders)}</td></tr>
        `).join('') || `<tr><td colspan="4" class="muted">Sin datos aún.</td></tr>`;
        document.getElementById('advChannelsBody').innerHTML = Object.entries(chMap).sort((a, b) => b[1].rev - a[1].rev).map(([ch, v]) => `
          <tr><td class="fw-bold">${esc(ch)}</td><td>${v.orders}</td><td>${v.clients.size}</td><td>${money(v.rev)}</td><td style="color:var(--ok); font-weight:700;">${money(v.profit)}</td></tr>
        `).join('') || `<tr><td colspan="5" class="muted">Sin datos aún.</td></tr>`;
      }
      document.getElementById('histSubAdv').addEventListener('click', () => { state.histSubMode = 'adv'; saveState(); renderHistorialHub(); });
      // ---- 10. MODO KIOSCO / PANTALLA DE COCINA ----
      let kitchenTimerSec = 900;
      let kitchenTimerInt = null;
      function updateKitchenClockUI() {
        const m = Math.floor(kitchenTimerSec / 60), s = kitchenTimerSec % 60;
        document.getElementById('kitchenClockDisplay').textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      }
      function playKitchenBeep() {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = ctx.createOscillator();
          osc.type = 'sine'; osc.frequency.value = 880;
          osc.connect(ctx.destination); osc.start();
          setTimeout(() => { osc.stop(); ctx.close(); }, 450);
        } catch (e) {}
      }
      function renderKitchenOverlay() {
        const orders = (getDay(state.activeDate).orders || [])
          .filter(o => o.status === 'pendiente' || o.status === 'en_preparacion')
          .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        document.getElementById('kitchenCountBadge').textContent = `${orders.length} pendiente(s)`;
        document.getElementById('kitchenOrdersGrid').innerHTML = orders.length === 0
          ? `<div style="grid-column:1/-1; text-align:center; padding:40px; font-size:24px; color:#4ADE80; font-weight:800;">Todo listo en cocina para hoy</div>`
          : orders.map(o => `
            <div class="kitchen-card ${o.status === 'en_preparacion' ? 'in-prep' : ''}">
              <div>
                <div class="row-between">
                  <span style="font-size:20px; font-weight:900;">${esc(o.client)}</span>
                  <span style="font-size:18px; font-weight:800; color:#FACC15;">${esc(o.time || 'Sin hora')}</span>
                </div>
                <div style="font-size:14px; color:#D4D4D8; margin:4px 0 10px;">${esc(o.colonia || o.zone)}</div>
                <div class="kitchen-items">${esc(describeOrderItems(o))}</div>
              </div>
              <button type="button" class="btn btn-ok" style="min-height:60px; font-size:20px; width:100%;" data-kitchen-done="${esc(o.id)}">LISTO PARA ENTREGA</button>
            </div>
          `).join('');
        updateKitchenClockUI();
      }
      document.getElementById('btnOpenKitchen').addEventListener('click', () => {
        document.getElementById('kitchenOverlay').classList.remove('hidden');
        renderKitchenOverlay();
      });
      document.getElementById('btnExitKitchen').addEventListener('click', () => {
        if (kitchenTimerInt) { clearInterval(kitchenTimerInt); kitchenTimerInt = null; }
        document.getElementById('kitchenOverlay').classList.add('hidden');
        renderCurrentView();
      });
      document.getElementById('kitchenOverlay').addEventListener('click', (e) => {
        const minBtn = e.target.closest('button[data-kt-min]');
        if (minBtn) {
          if (kitchenTimerInt) { clearInterval(kitchenTimerInt); kitchenTimerInt = null; }
          kitchenTimerSec = Number(minBtn.dataset.ktMin) * 60;
          updateKitchenClockUI();
          return;
        }
        const doneBtn = e.target.closest('button[data-kitchen-done]');
        if (doneBtn) {
          const ord = (getDay(state.activeDate).orders || []).find(o => o.id === doneBtn.dataset.kitchenDone);
          if (!ord) return;
          pushUndo();
          ord.status = 'en_ruta';
          logAudit(`Cocina marcó listo: ${ord.client}`);
          saveState(); renderKitchenOverlay(); toast(`${ord.client} listo para entrega`);
        }
      });
      document.getElementById('btnKitchenTimerStart').addEventListener('click', () => {
        if (kitchenTimerInt) { clearInterval(kitchenTimerInt); kitchenTimerInt = null; toast('Temporizador en pausa'); return; }
        kitchenTimerInt = setInterval(() => {
          if (kitchenTimerSec > 0) { kitchenTimerSec--; updateKitchenClockUI(); }
          else { clearInterval(kitchenTimerInt); kitchenTimerInt = null; playKitchenBeep(); toast('Tiempo de lote terminado'); }
        }, 1000);
      });
      document.getElementById('btnKitchenTimerReset').addEventListener('click', () => {
        if (kitchenTimerInt) { clearInterval(kitchenTimerInt); kitchenTimerInt = null; }
        kitchenTimerSec = 900; updateKitchenClockUI();
      });
      // ---- 11. DICTADO POR VOZ ----
      window.dipsSpeech=(text,command)=>{
        if(command){
          document.getElementById('txtVoiceCmdInput').value=text;interpretVoiceCommand(text);
        }else{
          state.importerOpen=true;showOrders();
          document.getElementById('txtWaImport').value=text;
          document.getElementById('btnParseWa').click();
          document.getElementById('importerWrap').scrollIntoView({block:'start'});
        }
      };
      document.getElementById('btnVoiceOrder').addEventListener('click', () => {
        if(window.DipsAndroid) return window.DipsAndroid.dictate(false);
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          toast('Tu navegador no soporta dictado por voz; pega o escribe el pedido en el cuadro.');
          return;
        }
        try {
          const rec = new SR();
          rec.lang = 'es-MX'; rec.interimResults = false; rec.maxAlternatives = 1;
          toast('Escuchando... dicta el pedido ahora');
          rec.onresult = (ev) => {
            window.dipsSpeech(ev.results[0][0].transcript,false);
            toast('Pedido dictado y analizado');
          };
          rec.onerror = () => toast('No se pudo capturar el audio. Intenta de nuevo.');
          rec.start();
        } catch (err) {
          toast('No se pudo iniciar el micrófono en este navegador.');
        }
      });
      // =========================================================================
      // V7 MODULES: MAYOREO/EVENTOS, MAPA DE DEMANDA, CONCILIACIÓN, MULTI-PUNTO,
      //             MANUAL/ONBOARDING/BUSCADOR, PLANTILLAS WA, AUDITORÍA/SELF-TEST,
      //             IDIOMA ES/EN + LETRA + TECLADO, REPORTES EJECUTIVOS
      // =========================================================================
      // ---- 1. MAYOREO Y EVENTOS ----
      function calcEventQuote() {
        const guests = Math.max(5, parseInt(document.getElementById('evGuests').value, 10) || 40);
        const perGuest = Math.max(0.1, parseFloat(document.getElementById('evPerGuest').value) || 0.5);
        const unitP = Math.max(25, parseFloat(document.getElementById('evUnitPrice').value) || 42);
        const depPct = Math.min(100, Math.max(10, parseFloat(document.getElementById('evDepositPct').value) || 50));
        const pieces = Math.max(4, Math.ceil(guests * perGuest));
        const liters = pieces * 0.25;
        const regularTotal = pieces * 50;
        const total = Math.round(pieces * unitP);
        const deposit = Math.round(total * (depPct / 100));
        const balance = total - deposit;
        return { guests, perGuest, unitP, depPct, pieces, liters, regularTotal, total, deposit, balance };
      }
      function renderWholesaleView() {
        const q = calcEventQuote();
        document.getElementById('evQuoteSummary').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Piezas sugeridas (250 g)</div><div class="s-val">${q.pieces} pzas</div><div class="text-xs muted">${fmtLiters(q.liters)} surtidos</div></div>
          <div class="stat-pill"><div class="s-lbl">Total mayoreo</div><div class="s-val" style="color:var(--vino);">${money(q.total)}</div><div class="text-xs muted">Ahorro ${money(Math.max(0, q.regularTotal - q.total))}</div></div>
          <div class="stat-pill"><div class="s-lbl">Anticipo (${q.depPct}%)</div><div class="s-val" style="color:var(--ok);">${money(q.deposit)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Saldo contra entrega</div><div class="s-val">${money(q.balance)}</div></div>
        `;
        const b2b = state.b2bClients || [];
        document.getElementById('b2bList').innerHTML = b2b.length === 0
          ? `<div class="text-sm muted">Sin negocios revendedores registrados aún.</div>`
          : b2b.map(b => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
              <div>
                <div class="fw-bold text-sm">${esc(b.name)} · <span style="color:var(--vino);">${money(b.price)}/250g</span></div>
                <div class="text-xs muted">Mínimo: ${b.minPcs} pzas · Crédito: ${b.creditDays} días · Saldo actual: <strong>${money(b.balance)}</strong></div>
              </div>
              <button type="button" class="btn btn-xs btn-outline" data-del-b2b="${esc(b.id)}">Borrar</button>
            </div>
          `).join('');
      }
      ['evGuests', 'evPerGuest', 'evUnitPrice', 'evDepositPct'].forEach(id => {
        document.getElementById(id).addEventListener('input', renderWholesaleView);
      });
      document.getElementById('costSubWholesale').addEventListener('click', () => { state.costSubMode = 'wholesale'; saveState(); renderCostsHub(); });
      document.getElementById('costSubRecon').addEventListener('click', () => { state.costSubMode = 'recon'; saveState(); renderCostsHub(); });
      document.getElementById('btnCopyEventQuote').addEventListener('click', () => {
        const q = calcEventQuote();
        const txt = `🎉 *COTIZACIÓN PARA EVENTO — DIPS DE DOÑA CONCHY*\nInvitados: ${q.guests}\nProducción sugerida: *${q.pieces} piezas de 250 g* (${fmtLiters(q.liters)}, sabores surtidos con pan tostado incluido)\nPrecio mayoreo: ${money(q.unitP)} c/u\n💰 *Total:* ${money(q.total)}\n📌 Anticipo (${q.depPct}%): ${money(q.deposit)} · Saldo: ${money(q.balance)}\n📍 Chenkú, Mérida · WhatsApp __DISPLAY__ · Para servirle 🙌`;
        copyText(txt, 'Cotización de evento copiada para WhatsApp');
      });
      document.getElementById('btnEventToOrder').addEventListener('click', () => {
        const q = calcEventQuote();
        pushUndo();
        const perFlav = Math.floor(q.pieces / 4);
        const rem = q.pieces % 4;
        const m = emptyMatrix();
        DISPLAY_FLAVORS.forEach((f, idx) => { m[f.id].s250 = perFlav + (idx < rem ? 1 : 0); });
        const ord = {
          id: 'ev-' + Date.now(), date: state.activeDate, client: `Evento (${q.guests} inv.)`,
          phone: '', colonia: 'Mérida', address: '', time: '', zone: 'Mérida (envío)',
          payment: 'Transferencia', deposit: q.deposit, channel: 'WhatsApp', invoiceable: false,
          rfc: '', payLink: '', branch: 'p1', status: 'pendiente', combo: 0, matrix: m,
        };
        getDay(state.activeDate).orders.unshift(ord);
        takeStock(ord);
        logAudit(`Cotización convertida a pedido: Evento ${q.guests} invitados`);
        saveState(); switchView('hoy'); toast('Cotización agregada como pedido de hoy');
      });
      document.getElementById('btnAddB2B').addEventListener('click', () => {
        const name = document.getElementById('b2bName').value.trim();
        if (!name) { toast('Escribe el nombre del negocio'); return; }
        pushUndo();
        state.b2bClients.push({
          id: 'b2b-' + Date.now(), name,
          price: Math.max(25, parseFloat(document.getElementById('b2bPrice').value) || 40),
          minPcs: Math.max(4, parseInt(document.getElementById('b2bMin').value, 10) || 12),
          creditDays: Math.max(0, parseInt(document.getElementById('b2bCreditDays').value, 10) || 7),
          balance: Math.max(0, parseFloat(document.getElementById('b2bBalance').value) || 0),
        });
        document.getElementById('b2bName').value = '';
        saveState(); renderWholesaleView(); toast('Negocio revendedor guardado');
      });
      document.getElementById('b2bList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-b2b]'); if (!b) return;
        pushUndo(); state.b2bClients = state.b2bClients.filter(x => x.id !== b.dataset.delB2b); saveState(); renderWholesaleView();
      });
      // ---- 3. CONCILIACIÓN DE TRANSFERENCIAS Y LINKS ----
      function renderReconView() {
        document.getElementById('recDate').value = document.getElementById('recDate').value || todayISO();
        let paidTransferOrders = 0;
        Object.values(state.days || {}).forEach(d => {
          (d.orders || []).forEach(o => {
            if (o.payment === 'Transferencia') {
              const m = orderMetrics(o);
              if (o.status === 'pagado') paidTransferOrders += m.rev;
              else if (m.deposit > 0) paidTransferOrders += m.deposit;
            }
          });
        });
        const bankReceived = (state.reconTxs || []).reduce((a, t) => a + (Number(t.amount) || 0), 0);
        const diff = bankReceived - paidTransferOrders;
        document.getElementById('reconKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Pedidos pagados (Transf.)</div><div class="s-val">${money(paidTransferOrders)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Abonos recibidos en banco</div><div class="s-val" style="color:var(--ok);">${money(bankReceived)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Diferencia conciliación</div><div class="s-val" style="color:${diff === 0 ? 'var(--ok)' : 'var(--danger)'};">${diff >= 0 ? '+' : ''}${money(diff)}</div></div>
        `;
        const alertEl = document.getElementById('reconDiffAlert');
        alertEl.classList.remove('hidden');
        if (diff === 0) {
          alertEl.className = 'alert alert-ok';
          alertEl.textContent = 'Conciliación cuadrada: todas las transferencias registradas coinciden con los pedidos marcados como pagados.';
        } else {
          alertEl.className = 'alert alert-danger';
          alertEl.textContent = diff < 0
            ? `Diferencia detectada: faltan ${money(Math.abs(diff))} en abonos bancarios por confirmar respecto a pedidos marcados pagados.`
            : `Diferencia detectada: hay ${money(diff)} de más en banco sin marcar como pagado en pedidos.`;
        }
        document.getElementById('reconTxList').innerHTML = (state.reconTxs || []).slice().reverse().map(t => `
          <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
            <div><strong class="text-sm">${esc(t.ref)}</strong> <span class="text-xs muted">· ${esc(t.date)}</span></div>
            <div style="display:flex; align-items:center; gap:8px;">
              <strong style="color:var(--ok);">${money(t.amount)}</strong>
              <button type="button" class="btn btn-xs btn-outline" data-del-tx="${esc(t.id)}">Borrar</button>
            </div>
          </div>
        `).join('') || `<div class="text-sm muted">Sin abonos registrados aún.</div>`;
      }
      document.getElementById('btnAddReconTx').addEventListener('click', () => {
        const ref = document.getElementById('recRef').value.trim();
        const amount = parseFloat(document.getElementById('recAmount').value) || 0;
        const date = document.getElementById('recDate').value || todayISO();
        if (!ref || amount <= 0) { toast('Ingresa referencia y monto'); return; }
        pushUndo();
        state.reconTxs.push({ id: 'tx-' + Date.now(), date, ref, amount });
        document.getElementById('recRef').value = ''; document.getElementById('recAmount').value = '';
        saveState(); renderReconView(); toast('Abono registrado para conciliación');
      });
      document.getElementById('reconTxList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-del-tx]'); if (!b) return;
        pushUndo(); state.reconTxs = state.reconTxs.filter(t => t.id !== b.dataset.delTx); saveState(); renderReconView();
      });
      // ---- 4. MULTI-PUNTO ----
      function renderMultiPointView() {
        const br = state.branches || { p1: 'Chenkú (Principal)', p2: 'Punto 2' };
        document.getElementById('mpName1').value = br.p1;
        document.getElementById('mpName2').value = br.p2;
        const filter = document.getElementById('multiReportFilter').value || 'all';
        let ordersCnt = 0, pieces = 0, rev = 0, profit = 0;
        Object.values(state.days || {}).forEach(d => {
          (d.orders || []).forEach(o => {
            const ob = o.branch || 'p1';
            if (filter === 'all' || ob === filter) {
              const m = orderMetrics(o);
              ordersCnt += 1; pieces += m.cups; rev += m.rev; profit += m.profit;
            }
          });
        });
        document.getElementById('multiReportKpis').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Pedidos</div><div class="s-val">${ordersCnt}</div></div>
          <div class="stat-pill"><div class="s-lbl">Piezas vendidas</div><div class="s-val">${pieces}</div></div>
          <div class="stat-pill"><div class="s-lbl">Ingreso</div><div class="s-val" style="color:var(--vino);">${money(rev)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Ganancia neta</div><div class="s-val" style="color:var(--ok);">${money(profit)}</div></div>
        `;
        const bs = state.branchStock;
        document.getElementById('multiStockTable').innerHTML = `
          <table><thead><tr><th>Sabor</th><th>${esc(br.p1)}</th><th>${esc(br.p2)}</th><th>Total</th></tr></thead>
          <tbody>${DISPLAY_FLAVORS.map(f => `<tr><td class="fw-bold">${f.name}</td><td>${bs.p1[f.id] || 0}</td><td>${bs.p2[f.id] || 0}</td><td class="fw-bold">${(bs.p1[f.id] || 0) + (bs.p2[f.id] || 0)}</td></tr>`).join('')}</tbody></table>
        `;
        document.getElementById('transfersLogList').innerHTML = (state.branchTransfers || []).slice(-5).reverse().map(t => `<div>• ${esc(t.date)}: ${t.qty} pzas ${esc(t.flavor)} (${esc(t.from)} → ${esc(t.to)})</div>`).join('') || 'Sin traspasos recientes.';
      }
      document.getElementById('invSubMulti').addEventListener('click', () => { state.invSubMode = 'multi'; saveState(); renderInventoryHub(); });
      document.getElementById('multiReportFilter').addEventListener('change', renderMultiPointView);
      document.getElementById('btnSaveBranchNames').addEventListener('click', () => {
        state.branches.p1 = document.getElementById('mpName1').value.trim() || 'Punto 1';
        state.branches.p2 = document.getElementById('mpName2').value.trim() || 'Punto 2';
        saveState(); renderMultiPointView(); toast('Nombres de puntos guardados');
      });
      document.getElementById('btnDoTransfer').addEventListener('click', () => {
        const from = document.getElementById('trFrom').value;
        const to = from === 'p1' ? 'p2' : 'p1';
        const flavor = document.getElementById('trFlavor').value;
        const qty = Math.max(1, parseInt(document.getElementById('trQty').value, 10) || 1);
        pushUndo();
        state.branchStock[from][flavor] = Math.max(0, (state.branchStock[from][flavor] || 0) - qty);
        state.branchStock[to][flavor] = (state.branchStock[to][flavor] || 0) + qty;
        state.branchTransfers.push({ date: todayISO(), from: state.branches[from], to: state.branches[to], flavor, qty });
        logAudit(`Traspaso multi-punto: ${qty} ${flavor} (${from}→${to})`);
        saveState(); renderMultiPointView(); toast('Traspaso registrado');
      });
      // ---- 2. MAPA DE DEMANDA MÉRIDA + 9. REPORTES EJECUTIVOS ----
      const MERIDA_ZONES = [
        { id: 'noroeste', name: 'Noroeste (Montejo / Américas)', keys: ['montejo', 'americas', 'américas', 'santa fe', 'dzitya', 'dzityá'] },
        { id: 'norte', name: 'Norte (Altabrisa / Cholul)', keys: ['altabrisa', 'cholul', 'montebello', 'tremo', 'san ramon', 'san ramón', 'garcia gineres', 'campestre'] },
        { id: 'conkal', name: 'Conkal / Chichí (Fuera)', keys: ['conkal', 'chichi', 'chichí'] },
        { id: 'poniente', name: 'Poniente (Chenkú / Pensiones)', keys: ['chenku', 'chenkú', 'pensiones', 'lindavista', 'xoclan', 'xoclán', 'residencial'] },
        { id: 'centro', name: 'Centro / Itzimná', keys: ['centro', 'itzimna', 'itzimná', 'mejorada', 'santa ana', 'santiago'] },
        { id: 'oriente', name: 'Oriente (Pacabtún / F. Velázquez)', keys: ['pacabtun', 'pacabtún', 'fidel', 'alemán', 'aleman', 'brises', 'los pinos'] },
        { id: 'caucel', name: 'Ciudad Caucel (Fuera)', keys: ['caucel', 'herradura', 'animaya'] },
        { id: 'sur', name: 'Sur (Opichén / Polígono 108)', keys: ['opichen', 'opichén', 'tixcacal', 'sur', 'poligono', 'polígono', 'san jose tecoh'] },
        { id: 'kanasin', name: 'Kanasín / Umán (Fuera)', keys: ['kanasin', 'kanasín', 'uman', 'umán', 'mulchechen'] },
      ];
      function classifyMeridaZone(ord) {
        const txt = ((ord.colonia || '') + ' ' + (ord.address || '') + ' ' + (ord.zone || '')).toLowerCase();
        for (const z of MERIDA_ZONES) {
          if (z.keys.some(k => txt.includes(k))) return z.id;
        }
        if (ord.zone === 'Fuera de periférico / Caucel') return 'caucel';
        return 'poniente';
      }
      function buildExecReportData(daysCount) {
        const stats = gatherRangeStats(daysCount, 0);
        const startISO = addDaysISO(todayISO(), -(daysCount - 1));
        const flavorPcs = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        const zoneStats = {};
        MERIDA_ZONES.forEach(z => { zoneStats[z.id] = { name: z.name, orders: 0, rev: 0 }; });
        const clientSet = new Set();
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          (d.orders || []).forEach(o => {
            const m = orderMetrics(o);
            const zid = classifyMeridaZone(o);
            zoneStats[zid].orders += 1; zoneStats[zid].rev += m.rev;
            if (dt >= startISO) {
              clientSet.add((o.client || '').toLowerCase());
              const p = computeProductionFromOrders([o]);
              DISPLAY_FLAVORS.forEach(f => { flavorPcs[f.id] += p.flavors[f.id].labels; });
            }
          });
        });
        const topFlavId = Object.entries(flavorPcs).sort((a, b) => b[1] - a[1])[0][0];
        const topFlavName = (DISPLAY_FLAVORS.find(f => f.id === topFlavId) || {}).name || 'Xcatik';
        const sortedZones = Object.values(zoneStats).sort((a, b) => b.orders - a.orders);
        const bestZone = sortedZones[0];
        const uncovered = sortedZones.filter(z => z.orders === 0);
        const wm = computeWeeklyWasteStats();
        const liquid = (Number(state.cashFlow.cashHand) || 0) + (Number(state.cashFlow.bank) || 0);
        const recs = [];
        recs.push(`Tu sabor líder es ${topFlavName} (${flavorPcs[topFlavId]} piezas en el periodo): produce un 20% extra de ${topFlavName} los días pico para no quedarte corto.`);
        if (uncovered.length > 0) recs.push(`Tienes ${uncovered.length} zona(s) de Mérida sin pedidos recientes (${uncovered.slice(0, 2).map(z => z.name).join(', ')}): publica un anuncio local dirigido a esa zona.`);
        if (wm.pct > 5) recs.push(`La merma semanal está en ${wm.pct.toFixed(1)}% (>5%): ajusta tu lote inicial y prioriza los lotes próximos a vencer.`);
        else recs.push(`Tu merma semanal está controlada (${wm.pct.toFixed(1)}%): mantén la rotación FIFO de lotes.`);
        const dormant = buildClientDirectory().filter(c => c.inactive).length;
        if (dormant > 0) recs.push(`Hay ${dormant} cliente(s) con más de 30 días sin pedir: envíales la plantilla de reactivación por WhatsApp.`);
        return { stats, topFlavName, bestZone, uncovered, zoneStats, clientCount: clientSet.size, wm, liquid, recs, daysCount };
      }
      function renderExecAndHeatMap() {
        const daysCount = parseInt(document.getElementById('execRangeSelect').value, 10) || 7;
        const data = buildExecReportData(daysCount);
        const maxOrd = Math.max(1, ...Object.values(data.zoneStats).map(z => z.orders));
        document.getElementById('heatUncoveredBadge').textContent = `Zonas sin cobertura: ${data.uncovered.length}`;
        document.getElementById('meridaHeatGrid').innerHTML = MERIDA_ZONES.map(z => {
          const st = data.zoneStats[z.id];
          const ratio = st.orders / maxOrd;
          const cls = st.orders === 0 ? 'heat-0' : (ratio > 0.65 ? 'heat-3' : (ratio > 0.3 ? 'heat-2' : 'heat-1'));
          const avgT = st.orders > 0 ? money(st.rev / st.orders) : 'Sin pedidos';
          return `
            <div class="heat-cell ${cls}">
              <strong class="text-xs">${esc(z.name)}</strong>
              <div style="font-size:16px; font-weight:900;">${st.orders} ped.</div>
              <div class="text-xs" style="opacity:0.9;">${st.orders > 0 ? 'Ticket: ' + avgT : 'Oportunidad para publicar'}</div>
            </div>
          `;
        }).join('');
        document.getElementById('execKpiGrid').innerHTML = `
          <div class="stat-pill"><div class="s-lbl">Ventas (${daysCount} d)</div><div class="s-val" style="color:var(--vino);">${money(data.stats.revenue)}</div><div class="text-xs muted">Ganancia: ${money(data.stats.profit)}</div></div>
          <div class="stat-pill"><div class="s-lbl">Mejor sabor</div><div class="s-val" style="font-size:15px;">${esc(data.topFlavName)}</div><div class="text-xs muted">Clientes activos: ${data.clientCount}</div></div>
          <div class="stat-pill"><div class="s-lbl">Mejor zona</div><div class="s-val" style="font-size:13px;">${esc(data.bestZone ? data.bestZone.name : '—')}</div><div class="text-xs muted">${data.bestZone ? data.bestZone.orders + ' pedido(s)' : ''}</div></div>
          <div class="stat-pill"><div class="s-lbl">Flujo / Merma</div><div class="s-val" style="font-size:15px;">${money(data.liquid)}</div><div class="text-xs muted">Merma 7d: ${data.wm.pct.toFixed(1)}%</div></div>
        `;
        document.getElementById('execRecsList').innerHTML = data.recs.map(r => `<div class="text-xs">• ${esc(r)}</div>`).join('');
      }
      document.getElementById('histSubExec').addEventListener('click', () => { state.histSubMode = 'exec'; saveState(); renderHistorialHub(); });
      document.getElementById('execRangeSelect').addEventListener('change', renderExecAndHeatMap);
      document.getElementById('btnCopyExecWA').addEventListener('click', () => {
        const d = buildExecReportData(parseInt(document.getElementById('execRangeSelect').value, 10) || 7);
        const txt = `📊 *REPORTE EJECUTIVO (${d.daysCount} días) — DIPS DE DOÑA CONCHY*\n💰 Ventas: ${money(d.stats.revenue)} · Ganancia neta: ${money(d.stats.profit)}\n🏆 Mejor sabor: ${d.topFlavName} · Mejor zona: ${d.bestZone ? d.bestZone.name : '—'}\n👥 Clientes: ${d.clientCount} · Merma: ${d.wm.pct.toFixed(1)}% · Flujo: ${money(d.liquid)}\n\n💡 *Recomendaciones:*\n` + d.recs.map(r => '• ' + r).join('\n');
        copyText(txt, 'Reporte ejecutivo copiado');
      });
      document.getElementById('btnPrintExecReport').addEventListener('click', () => {
        const d = buildExecReportData(parseInt(document.getElementById('execRangeSelect').value, 10) || 7);
        printCustomMarkup(`
          <h2>Reporte Ejecutivo (${d.daysCount} días) — Dips de Doña Conchy</h2>
          <p>Fecha: ${todayISO()} · Chenkú, Mérida</p>
          <table style="width:100%; border-collapse:collapse;" border="1" cellpadding="8">
            <tr><th>Ventas</th><td>${money(d.stats.revenue)}</td><th>Ganancia neta</th><td>${money(d.stats.profit)}</td></tr>
            <tr><th>Mejor sabor</th><td>${esc(d.topFlavName)}</td><th>Mejor zona</th><td>${esc(d.bestZone ? d.bestZone.name : '—')}</td></tr>
            <tr><th>Clientes periodo</th><td>${d.clientCount}</td><th>Merma semanal</th><td>${d.wm.pct.toFixed(1)}%</td></tr>
            <tr><th>Flujo disponible</th><td colspan="3">${money(d.liquid)}</td></tr>
          </table>
          <h3>Recomendaciones automáticas</h3>
          <ul>${d.recs.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        `);
      });
      // ---- 6. PLANTILLAS DE MENSAJES AVANZADAS ----
      const TPL_LABELS = {
        bienvenida: 'Bienvenida', confirm: 'Confirmación de pedido', en_camino: 'En camino',
        gracias: 'Agradecimiento', encuesta: 'Encuesta post-entrega', reactivacion: 'Reactivación (+30 días)',
        cierre_cupo: 'Cierre de cupo', temporada: 'Temporada', referido: 'Programa de referidos',
      };
      function fillTemplate(key, vars) {
        const raw = (state.waTemplates && state.waTemplates[key]) || defaultWaTemplates()[key] || '';
        return raw
          .replace(/\{nombre\}/g, vars.nombre || '')
          .replace(/\{sabores\}/g, vars.sabores || '')
          .replace(/\{total\}/g, vars.total || '')
          .replace(/\{fecha\}/g, vars.fecha || '')
          .replace(/\{hora\}/g, vars.hora || 'horario por definir');
      }
      function renderTemplatesEditor() {
        const tpls = state.waTemplates || defaultWaTemplates();
        document.getElementById('templatesEditorList').innerHTML = Object.keys(TPL_LABELS).map(k => {
          const sample = fillTemplate(k, { nombre: 'Ana', sabores: '1 Kilo combinado surtido', total: '$200', fecha: state.activeDate, hora: '18:30' });
          return `
            <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:12px; border:1px solid var(--border);">
              <div class="row-between">
                <strong class="text-sm">${TPL_LABELS[k]}</strong>
                <button type="button" class="btn btn-xs btn-wa" data-copy-tpl="${k}">Copiar ejemplo</button>
              </div>
              <textarea class="textarea" rows="2" data-edit-tpl="${k}">${esc(tpls[k] || '')}</textarea>
              <div class="text-xs muted"><strong>Vista previa:</strong> ${esc(sample)}</div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('cliSubTpl').addEventListener('click', () => { state.cliSubMode = 'tpl'; saveState(); renderClientsHub(); });
      document.getElementById('templatesEditorList').addEventListener('input', (e) => {
        const ta = e.target.closest('textarea[data-edit-tpl]'); if (!ta) return;
        state.waTemplates[ta.dataset.editTpl] = ta.value;
        saveState();
      });
      document.getElementById('templatesEditorList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-copy-tpl]'); if (!b) return;
        const msg = fillTemplate(b.dataset.copyTpl, { nombre: 'Cliente', sabores: 'Kilo combinado surtido', total: '$200', fecha: state.activeDate, hora: '18:30' });
        copyText(msg, 'Plantilla copiada para WhatsApp');
      });
      document.getElementById('btnResetTemplates').addEventListener('click', () => {
        pushUndo(); state.waTemplates = defaultWaTemplates(); saveState(); renderTemplatesEditor(); toast('Plantillas restauradas');
      });
      // ---- 5. MANUAL, BUSCADOR DE FUNCIONES Y TOUR GUIADO ----
      const FEATURE_INDEX = [
        { title: 'Registrar pedido rápido o importar WhatsApp / voz', keys: 'pedido whatsapp importar voz dictar nuevo', view: 'hoy' },
        { title: 'Imprimir etiquetas circulares 6 cm', keys: 'etiquetas imprimir 6cm circulares', view: 'hoy' },
        { title: 'Modo Puesto / Feria (caja rápida y cambio)', keys: 'puesto feria caja cambio efectivo corte', action: () => document.getElementById('btnOpenPos').click() },
        { title: 'Modo Kiosco / Pantalla de Cocina con temporizador', keys: 'cocina kiosco pantalla temporizador listo', action: () => document.getElementById('btnOpenKitchen').click() },
        { title: 'Ruta de entregas, Modo Repartidor y gasolina', keys: 'ruta moto repartidor gasolina km maps zonas', view: 'ruta' },
        { title: 'Calendario, días cerrados, recurrentes y recordatorios 7 días', keys: 'calendario recurrente recordatorio 7 dias agenda', view: 'calendario', sub: () => { state.calSubMode = 'reminders'; } },
        { title: 'Temporada Año Nuevo 2026 y cupo', keys: 'temporada cupo año nuevo cierre', view: 'temporada' },
        { title: 'Pronóstico de demanda y Bitácora del clima', keys: 'pronostico demanda bitacora clima lluvia', view: 'historial', sub: () => { state.histSubMode = 'forecast'; } },
        { title: 'Análisis avanzado (hora pico, colonias, canales)', keys: 'analisis avanzado colonias canales facebook marketplace', view: 'historial', sub: () => { state.histSubMode = 'adv'; } },
        { title: 'Mapa de demanda Mérida y Reporte Ejecutivo', keys: 'mapa calor merida ejecutivo recomendaciones', view: 'historial', sub: () => { state.histSubMode = 'exec'; } },
        { title: 'Registrar merma o desperdicio (>5%)', keys: 'merma desperdicio derrame prueba caducidad', view: 'inventario', sub: () => { state.invSubMode = 'waste'; } },
        { title: 'Lista de compras inteligente por proveedor', keys: 'compras super mercado empaques lista', view: 'inventario', sub: () => { state.invSubMode = 'shop'; } },
        { title: 'Lotes FIFO, caducidad 14 días y Control de Calidad (QC)', keys: 'lotes caducidad fifo calidad foto temperatura', view: 'inventario', sub: () => { state.invSubMode = 'lots'; } },
        { title: 'Proveedores y comparador de precios históricos', keys: 'proveedores comparador precios alza 10%', view: 'inventario', sub: () => { state.invSubMode = 'supp'; } },
        { title: 'Multi-Punto y traspasos entre puntos', keys: 'multi punto sucursal traspaso', view: 'inventario', sub: () => { state.invSubMode = 'multi'; } },
        { title: 'Recetario editable y costo real por sabor', keys: 'recetario receta ingredientes costo real gramos', view: 'costos', sub: () => { state.costSubMode = 'recipe'; } },
        { title: 'Simulador de precios y punto de equilibrio', keys: 'simulador punto equilibrio gastos fijos', view: 'costos', sub: () => { state.costSubMode = 'sim'; } },
        { title: 'Promociones y tarifas de envío por zona', keys: 'promociones envio zona tarifas historial precio', view: 'costos', sub: () => { state.costSubMode = 'promos'; } },
        { title: 'Flujo de efectivo, cuentas y meta de ahorro', keys: 'flujo efectivo caja banco ahorro cuentas pagar cobrar', view: 'costos', sub: () => { state.costSubMode = 'cash'; } },
        { title: 'Ayudante y pagos semanales', keys: 'ayudante repartidor sueldo pago entregas corte', view: 'costos', sub: () => { state.costSubMode = 'helper'; } },
        { title: 'Impuestos y Facturación (RFC / contador)', keys: 'impuestos facturacion rfc contador csv', view: 'costos', sub: () => { state.costSubMode = 'tax'; } },
        { title: 'Mayoreo, cotizador de eventos y revendedores', keys: 'mayoreo eventos fiestas cotizador cafeteria tienda revendedor', view: 'costos', sub: () => { state.costSubMode = 'wholesale'; } },
        { title: 'Conciliación bancaria y links de cobro', keys: 'conciliacion pagos link cobro transferencia banco', view: 'costos', sub: () => { state.costSubMode = 'recon'; } },
        { title: 'Tarjeta de sellos, referidos, encuestas y Plantillas WA', keys: 'lealtad sellos referidos encuestas plantillas whatsapp clientes', view: 'clientes', sub: () => { state.cliSubMode = 'tpl'; } },
        { title: 'Catálogo público, disponibilidad hoy y código QR', keys: 'catalogo publico qr agotado empaques', view: 'catalogo' },
      ];
      const CONTEXT_HELP = {
        hoy: 'En Hoy registras pedidos (manual, pegando WhatsApp o dictando por voz), ves litros/vasos exactos e imprimes etiquetas de 6 cm.',
        ruta: 'En Ruta ves tus paradas ordenadas desde Chenkú, abres Modo Repartidor en moto y controlas kilómetros y gasolina.',
        calendario: 'En Calendario ves tu mes/semana, marcas días cerrados, programas pedidos recurrentes y ves tu agenda de próximos 7 días.',
        temporada: 'En Temporada controlas el cupo de Año Nuevo 2026 (cierre 29 dic, entrega 30 dic) con proyección de llenado.',
        historial: 'En Historial tienes estadísticas, pronóstico de demanda, bitácora del clima, análisis avanzado, mapa de Mérida y reporte ejecutivo.',
        inventario: 'En Inventario controlas existencias, compras inteligentes, mermas, lotes FIFO (14 días), control de calidad, proveedores y Multi-Punto.',
        costos: 'En Costos y Promos gestionas recetario real, simulador, promociones, envíos, flujo de efectivo, ayudante, facturación, mayoreo y conciliación.',
        clientes: 'En Clientes llevas tarjetas de sellos, códigos de referido, encuestas post-entrega y tu biblioteca de plantillas WhatsApp.',
        catalogo: 'En Catálogo y QR marcas sabores agotados hoy y descargas/imprimes el QR escaneable para tus empaques (solo Chenkú, Mérida).',
      };
      function renderHelpSearch(q) {
        const norm = (q || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const matches = FEATURE_INDEX.filter(it => !norm || (it.title + ' ' + it.keys).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(norm));
        document.getElementById('helpSearchResults').innerHTML = matches.map((it, idx) => `
          <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; padding:8px 10px;">
            <span class="text-xs fw-bold">${esc(it.title)}</span>
            <button type="button" class="btn btn-xs btn-primary" data-jump-feat="${FEATURE_INDEX.indexOf(it)}">Ir</button>
          </div>
        `).join('') || `<div class="text-xs muted">Sin coincidencias. Prueba con "merma", "lote", "mayoreo" o "QR".</div>`;
      }
      document.getElementById('btnOpenHelp').addEventListener('click', () => {
        document.getElementById('contextHelpBox').textContent = CONTEXT_HELP[state.activeView] || CONTEXT_HELP.hoy;
        document.getElementById('helpSearchInput').value = '';
        renderHelpSearch('');
        document.getElementById('helpModal').classList.remove('hidden');
      });
      document.getElementById('btnCloseHelp').addEventListener('click', () => document.getElementById('helpModal').classList.add('hidden'));
      document.getElementById('helpSearchInput').addEventListener('input', (e) => renderHelpSearch(e.target.value));
      document.getElementById('helpSearchResults').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-jump-feat]'); if (!b) return;
        const feat = FEATURE_INDEX[Number(b.dataset.jumpFeat)];
        document.getElementById('helpModal').classList.add('hidden');
        if (feat.action) { feat.action(); return; }
        if (feat.sub) feat.sub();
        if (feat.view) switchView(feat.view);
      });
      const TOUR_STEPS = [
        { title: '1. Pedidos y Producción al instante', text: 'En "Hoy" pega mensajes de WhatsApp o dicta por voz; la app calcula litros, vasos Jaguar, tapas, etiquetas y pan tostado automáticamente.', view: 'hoy' },
        { title: '2. Modos Cocina, Puesto y Repartidor', text: 'Usa los botones "Cocina" y "Puesto" arriba para trabajar en pantalla grande o cobrar en ferias, y "Modo Repartidor" dentro de Ruta.', view: 'ruta' },
        { title: '3. Inventario, Lotes FIFO y Compras', text: 'Controla lotes con caducidad a 14 días, checklist de calidad, mermas (>5%), proveedores y Multi-Punto en Inventario.', view: 'inventario' },
        { title: '4. Finanzas, Mayoreo y Conciliación', text: 'En Costos y Promos tienes recetario real, flujo de efectivo, meta de ahorro, cotizador de eventos, facturación y conciliación.', view: 'costos' },
        { title: '5. Mapa de Mérida, Reporte Ejecutivo y QR', text: 'Consulta el mapa de demanda y recomendaciones en Historial, y descarga el código QR offline de tu catálogo en Catálogo y QR.', view: 'catalogo' },
      ];
      let tourIdx = 0;
      function renderTourBanner() {
        const step = TOUR_STEPS[tourIdx];
        document.getElementById('tourStepTitle').textContent = step.title;
        document.getElementById('tourStepText').textContent = step.text;
        document.getElementById('tourStepCounter').textContent = `${tourIdx + 1} / ${TOUR_STEPS.length}`;
        document.getElementById('btnTourPrev').disabled = tourIdx === 0;
        document.getElementById('btnTourNext').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Finalizar' : 'Siguiente';
        document.getElementById('tourBanner').classList.remove('hidden');
        if (state.activeRole === 'dueno') switchView(step.view);
      }
      document.getElementById('btnStartTour').addEventListener('click', () => {
        document.getElementById('helpModal').classList.add('hidden');
        tourIdx = 0; renderTourBanner();
      });
      document.getElementById('btnTourSkip').addEventListener('click', () => {
        state.tourDone = true; saveState(); document.getElementById('tourBanner').classList.add('hidden');
      });
      document.getElementById('btnTourPrev').addEventListener('click', () => {
        if (tourIdx > 0) { tourIdx--; renderTourBanner(); }
      });
      document.getElementById('btnTourNext').addEventListener('click', () => {
        if (tourIdx < TOUR_STEPS.length - 1) { tourIdx++; renderTourBanner(); }
        else { state.tourDone = true; saveState(); document.getElementById('tourBanner').classList.add('hidden'); toast('Tour completado'); }
      });
      // ---- 7. AUDITORÍA Y CONFIABILIDAD (VERIFICAR SISTEMA + ERROR LOG) ----
      window.addEventListener('error', (ev) => {
        try {
          if (!Array.isArray(state.errorLog)) state.errorLog = [];
          state.errorLog.unshift({ at: todayISO(), msg: String(ev.message || 'Error desconocido') });
          state.errorLog = state.errorLog.slice(0, 20);
          saveState();
        } catch (e) {}
      });
      document.getElementById('btnVerifySystem').addEventListener('click', () => {
        const checks = [];
        // Test 1: Order math (1 combo = 4 cups = 1.0L = $200)
        const tCombo = orderMetrics({ combo: 1, matrix: emptyMatrix(), date: '2099-01-01', zone: 'Recoge en Chenkú' });
        checks.push({ ok: tCombo.baseRev === 200 && tCombo.liters === 1 && tCombo.cups === 4, msg: 'Cálculo Kilo Combinado ($200, 1.0 L, 4 vasos)' });
        // Test 2: Individual sizes math
        const tm = emptyMatrix(); tm.ajo.s250 = 1; tm.xcatik.s500 = 1; tm.queso.s1000 = 1;
        const tInd = orderMetrics({ combo: 0, matrix: tm, date: '2099-01-01', zone: 'Recoge en Chenkú' });
        checks.push({ ok: tInd.baseRev === 350 && tInd.liters === 1.75 && tInd.eq250 === 7, msg: 'Conversión piezas → litros y totales ($350, 1.75 L)' });
        // Test 3: Inventory non-negative
        const negInv = Object.values(state.inventory.items || {}).some(x => x.stock < 0);
        checks.push({ ok: !negInv, msg: 'Integridad de inventario (sin existencias negativas)' });
        // Test 4: Season quota consistency
        const sp = computeProductionFromOrders(state.season.orders || []);
        checks.push({ ok: sp.cups.total >= 0 && Number(state.season.maxPieces) > 0, msg: `Cupo de temporada válido (${sp.cups.total}/${state.season.maxPieces} pzas)` });
        // Test 5: Privacy check (public catalog only Chenkú, Mérida)
        const pubTxt = buildCatalogWhatsAppText();
        checks.push({ ok: pubTxt.includes('Chenkú, Mérida') && pubTxt.includes('__DISPLAY__'), msg: 'Reglas públicas (Chenkú, Mérida y WA __DISPLAY__)' });
        const allOk = checks.every(c => c.ok);
        document.getElementById('systemVerifyResults').innerHTML = checks.map(c => `<div style="color:${c.ok ? 'var(--ok)' : 'var(--danger)'}; font-weight:700;">${c.ok ? 'OK' : 'REVISAR'} · ${esc(c.msg)}</div>`).join('');
        document.getElementById('errorLogCount').textContent = `Errores registrados: ${(state.errorLog || []).length}`;
        toast(allOk ? 'Verificación completa: todo cuadra correctamente' : 'Se detectó una diferencia; revisa el reporte');
      });
      document.getElementById('btnRecoverSnapshot').addEventListener('click', () => {
        try {
          const snaps = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) || '[]');
          if (!snaps.length) { toast('No hay respaldos automáticos disponibles aún'); return; }
          const latest = snaps[0];
          state = JSON.parse(latest.data);
          saveState(); renderCurrentView(); toast(`Datos recuperados del respaldo ${latest.date}`);
        } catch (e) {
          toast('No se pudo leer el respaldo local');
        }
      });
      // ---- 8. IDIOMA (ES / EN) + TAMAÑO DE LETRA + TECLADO (ESC) ----
      const I18N_NAV = {
        es: { hoy: 'Hoy', ruta: 'Ruta', calendario: 'Calendario', temporada: 'Temporada', historial: 'Historial', inventario: 'Inventario', costos: 'Costos y Promos', clientes: 'Clientes', catalogo: 'Catálogo y QR', cocina: 'Cocina', puesto: 'Puesto', seg: 'Seguridad' },
        en: { hoy: 'Today', ruta: 'Route', calendario: 'Calendar', temporada: 'Season', historial: 'Analytics', inventario: 'Inventory', costos: 'Costs & Promos', clientes: 'Clients', catalogo: 'Catalog & QR', cocina: 'Kitchen', puesto: 'POS Stall', seg: 'Security' },
      };
      function applyLanguageAndFont() {
        const lang = state.lang === 'en' ? 'en' : 'es';
        document.documentElement.lang = lang;
        document.getElementById('btnLangToggle').textContent = lang.toUpperCase();
        const dict = I18N_NAV[lang];
        document.querySelectorAll('#mainNav .nav-tab').forEach(tab => {
          const v = tab.dataset.view;
          if (!dict[v]) return;
          for (const node of tab.childNodes) {
            if (node.nodeType === 3 && node.textContent.trim().length > 0) {
              node.textContent = ' ' + dict[v] + ' ';
              break;
            }
          }
        });
        document.documentElement.classList.remove('font-lg', 'font-xl');
        if (state.fontScale === 'lg') document.documentElement.classList.add('font-lg');
        else if (state.fontScale === 'xl') document.documentElement.classList.add('font-xl');
        document.getElementById('btnFontScale').textContent = state.fontScale === 'xl' ? 'A++' : (state.fontScale === 'lg' ? 'A+' : 'A');
      }
      document.getElementById('btnLangToggle').addEventListener('click', () => {
        state.lang = state.lang === 'en' ? 'es' : 'en';
        applyLanguageAndFont(); saveState();
        toast(state.lang === 'en' ? 'Interface switched to English' : 'Interfaz en Español');
      });
      document.getElementById('btnFontScale').addEventListener('click', () => {
        state.fontScale = state.fontScale === 'normal' ? 'lg' : (state.fontScale === 'lg' ? 'xl' : 'normal');
        applyLanguageAndFont(); saveState();
        toast('Tamaño de letra: ' + (state.fontScale === 'xl' ? 'Muy grande' : (state.fontScale === 'lg' ? 'Grande' : 'Normal')));
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          ['helpModal', 'backupModal', 'notifModal', 'labelsModal', 'editOrderModal', 'confirmModal'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
          });
        }
      });
      // =========================================================================
      // V8 MODULES: PREDICCIÓN CALENDARIO+CLIMA, HOJA DE RUTA IMPRIMIBLE,
      //             CRM SEGMENTADO+RESPUESTAS, PRECIOS TEMPORADA, TABLERO METAS,
      //             PORTABILIDAD JSON/CSV, MODO SIN CONEXIÓN + COLA PENDIENTES
      // =========================================================================
      // ---- 8. MODO SIN CONEXIÓN + COLA DE CAMBIOS PENDIENTES ----
      function updateOfflineIndicator() {
        const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
        const q = Number((state && state.pendingChangesCount) || 0);
        const txt = document.getElementById('offlineStatusText');
        if (txt) txt.textContent = online ? (q > 0 ? `Local · ${q} sin respaldar` : 'Local · Al día') : `Sin conexión · ${q} en cola`;
        const b = document.getElementById('backupPendingBadge');
        if (b) b.textContent = `${q} cambio(s) en cola`;
        const lbl = document.getElementById('lastBackupDateLabel');
        if (lbl) {
          lbl.textContent = state && state.lastExportAt
            ? 'Último respaldo manual: ' + new Date(state.lastExportAt).toLocaleString('es-MX')
            : 'Último respaldo manual: Sin respaldo registrado';
        }
      }
      window.addEventListener('online', updateOfflineIndicator);
      window.addEventListener('offline', updateOfflineIndicator);
      document.getElementById('btnExportCSVModal').addEventListener('click', () => {
        document.getElementById('btnExportCSV').click();
      });
      window.backupCompleted = () => {
        state.pendingChangesCount = 0;
        state.lastExportAt = Date.now();
        saveState(true);
        renderNavBadges();
      };
      document.getElementById('btnOpenBackup').addEventListener('click', updateOfflineIndicator);
      function getLocalCalendarMultiplier(dateISO) {
        const p = dateISO.split('-').map(Number);
        const m = p[1], d = p[2];
        const dow = new Date(p[0], m - 1, d).getDay();
        if (m === 12 && d >= 28 && d <= 31) return { mult: 1.65, label: 'Año Nuevo (+65%)' };
        if (m === 12 && d >= 16 && d <= 24) return { mult: 1.45, label: 'Posadas (+45%)' };
        if (m === 1 && d >= 4 && d <= 6) return { mult: 1.40, label: 'Día de Reyes (+40%)' };
        if ((d >= 14 && d <= 16) || d >= 29 || d === 1) return { mult: 1.25, label: 'Quincena (+25%)' };
        if (dow === 5 || dow === 6) return { mult: 1.30, label: 'Fin de semana / Puente (+30%)' };
        return { mult: 1.0, label: 'Día normal (×1.00)' };
      }
      const WEATHER_MULT = { soleado: 1.0, calor: 1.05, nublado: 0.95, norte: 0.85, lluvia: 0.78 };
      const _origRenderDemandForecast = renderDemandForecast;
      renderDemandForecast = function () {
        _origRenderDemandForecast();
        const dtEl = document.getElementById('fcTargetDate');
        if (!dtEl.value) dtEl.value = addDaysISO(todayISO(), 1);
        const targetDate = dtEl.value;
        const wKey = document.getElementById('fcTargetWeather').value || 'soleado';
        const calInfo = getLocalCalendarMultiplier(targetDate);
        const totalMult = calInfo.mult * (WEATHER_MULT[wKey] || 1.0);
        document.getElementById('fcCalendarFactorBox').textContent = `${calInfo.label} · Total ×${totalMult.toFixed(2)}`;
        document.getElementById('forecastTmrwDate').textContent = targetDate;
        const dates = Object.keys(state.days || {}).filter(d => computeDayCombined(state.days[d]).cups.total > 0);
        const activeDays = Math.max(1, dates.length);
        const flavorSum = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        dates.forEach(d => {
          const p = computeDayCombined(state.days[d]);
          DISPLAY_FLAVORS.forEach(f => { flavorSum[f.id] += p.flavors[f.id].labels; });
        });
        const plannedProd = computeDayCombined(getDay(targetDate));
        let totalSug = 0, totalPlanned = 0;
        document.getElementById('forecastTomorrowBody').innerHTML = DISPLAY_FLAVORS.map(f => {
          const sug = Math.max(1, Math.ceil((flavorSum[f.id] / activeDays) * totalMult));
          const plan = plannedProd.flavors[f.id].labels;
          totalSug += sug; totalPlanned += plan;
          const diff = plan - sug;
          const statusTag = diff < 0
            ? `<span class="badge st-pendiente">Corta (${diff})</span>`
            : (diff > Math.ceil(sug * 0.35) ? `<span class="badge st-en_preparacion">Sobra (+${diff})</span>` : `<span class="badge st-entregado">En rango</span>`);
          return `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px;">
              <div><strong class="text-sm">${f.name}</strong><div class="text-xs muted">Planeado: ${plan} pza(s) · Sugerido: <strong>${sug} pza(s)</strong></div></div>
              <div style="text-align:right;">${statusTag}<div class="text-xs muted">${fmtLiters(sug * 0.25)}</div></div>
            </div>
          `;
        }).join('');
        const gapBox = document.getElementById('fcGapAlertBox');
        gapBox.classList.remove('hidden');
        if (totalPlanned < totalSug) {
          gapBox.className = 'alert alert-danger';
          gapBox.textContent = `Alerta de demanda: tu producción planeada para ${targetDate} (${totalPlanned} pzas) queda corta frente al pronóstico (${totalSug} pzas). Te sugerimos preparar ${totalSug - totalPlanned} pieza(s) más.`;
        } else if (totalPlanned > Math.ceil(totalSug * 1.35)) {
          gapBox.className = 'alert alert-warn';
          gapBox.textContent = `Alerta de sobrante: tu producción planeada (${totalPlanned} pzas) supera en ${totalPlanned - totalSug} pzas el pronóstico (${totalSug} pzas). Revisa para evitar merma.`;
        } else {
          gapBox.className = 'alert alert-ok';
          gapBox.textContent = `Producción balanceada para ${targetDate}: planeado ${totalPlanned} pzas vs. pronóstico ${totalSug} pzas.`;
        }
      };
      document.getElementById('fcTargetDate').addEventListener('change', () => renderDemandForecast());
      document.getElementById('fcTargetWeather').addEventListener('change', () => renderDemandForecast());
      // ---- 2. HOJA DE RUTA IMPRIMIBLE ----
      document.getElementById('btnPrintRouteSheet').addEventListener('click', () => {
        const stops = getOrderedRouteStops();
        const gc = state.gasConfig || { pricePerLiter: 24.5, kmPerLiter: 32 };
        const km = (state.routeLogs[state.activeDate] && state.routeLogs[state.activeDate].km) || Number((stops.length * 4.2).toFixed(1));
        const gas = (km / Math.max(1, gc.kmPerLiter)) * gc.pricePerLiter;
        const estMin = Math.round(stops.length * 14);
        const rows = stops.map((o, idx) => {
          const m = orderMetrics(o);
          const due = o.status === 'pagado' ? 'PAGADO' : money(m.balance);
          return `<tr><td>${idx + 1}</td><td><strong>${esc(o.client)}</strong><br/>${esc(o.phone || '—')}</td><td>${esc(o.colonia || o.zone)}<br/>${esc(o.address || '')}</td><td>${esc(describeOrderItems(o))}</td><td>${esc(o.payment || 'Por definir')}<br/><strong>${due}</strong></td><td style="text-align:center;">[ &nbsp; ]</td></tr>`;
        }).join('') || `<tr><td colspan="6">Sin entregas programadas para ${state.activeDate}.</td></tr>`;
        printCustomMarkup(`
          <h2>Hoja de Ruta — Dips de Doña Conchy (${state.activeDate})</h2>
          <p><strong>Salida:</strong> Chenkú, Mérida · <strong>Paradas:</strong> ${stops.length} · <strong>Distancia est.:</strong> ${km} km · <strong>Tiempo est.:</strong> ${estMin} min · <strong>Gasolina est.:</strong> ${moneyDec(gas)}</p>
          <table style="width:100%; border-collapse:collapse; font-size:12px;" border="1" cellpadding="6">
            <thead><tr><th>#</th><th>Cliente</th><th>Dirección / Colonia</th><th>Pedido</th><th>Pago / Cobro</th><th>OK</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `);
      });
      // ---- 4. CRM SEGMENTACIÓN Y REACTIVACIÓN ----
      function classifyCrmSegment(c) {
        if (c.inactive) return 'dormant';
        if (c.orderCount >= 3 || c.totalSpent >= 600) return 'vip';
        if (c.orderCount >= 2) return 'freq';
        return 'new';
      }
      const _origRenderClientsWithLoyalty = renderClientsWithLoyalty;
      renderClientsWithLoyalty = function () {
        const seg = state.crmSegment || 'all';
        document.querySelectorAll('#crmSegmentTabs button').forEach(b => b.classList.toggle('active', b.dataset.crm === seg));
        const tplInp = document.getElementById('crmQuickReactTpl');
        if (tplInp && !tplInp.matches(':focus')) tplInp.value = (state.waTemplates && state.waTemplates.reactivacion) || defaultWaTemplates().reactivacion;
        const respCount = Object.values(state.reactivationResponses || {}).filter(v => v && v.replied).length;
        const stBadge = document.getElementById('crmReactivationStats');
        if (stBadge) stBadge.textContent = `Respuestas reactivación: ${respCount}`;
        const q = (document.getElementById('clientSearch').value || '').trim().toLowerCase();
        let list = buildClientDirectory();
        if (state.filterInactiveClients) list = list.filter(c => c.inactive);
        if (seg !== 'all') list = list.filter(c => classifyCrmSegment(c) === seg);
        if (q) list = list.filter(c => c.name.toLowerCase().includes(q) || (c.colonia || '').toLowerCase().includes(q) || (c.phone || '').includes(q));
        document.getElementById('btnFilterInactive').className = state.filterInactiveClients ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-outline';
        const el = document.getElementById('clientsList');
        if (list.length === 0) { el.innerHTML = `<div class="card text-sm muted">No se encontraron clientes en este segmento.</div>`; return; }
        const goal = Math.max(2, parseInt(state.loyaltyConfig.stampsGoal, 10) || 6);
        const segNames = { vip: 'VIP', freq: 'Frecuente', new: 'Nuevo', dormant: 'Dormido +30d' };
        el.innerHTML = list.map(c => {
          const hasPhone = String(c.phone || '').replace(/\D/g, '').length >= 7;
          const claimed = state.loyaltyRewardsClaimed[c.key] || 0;
          const availStamps = Math.max(0, c.orderCount - claimed * goal);
          const readyReward = availStamps >= goal;
          const refCode = getClientRefCode(c);
          const cSeg = classifyCrmSegment(c);
          const resp = (state.reactivationResponses || {})[c.key] || { replied: false, date: '' };
          const dots = Array.from({ length: goal }, (_, i) => `<span class="stamp-dot ${i < Math.min(goal, availStamps) ? 'filled' : ''}">${i + 1}</span>`).join('');
          const reactMsg = fillTemplate('reactivacion', { nombre: c.name, sabores: c.favorite, total: '', fecha: todayISO(), hora: '' });
          const refMsg = `¡Hola ${c.name}! 🎉 Tu código de referido en Dips de Doña Conchy es *${refCode}*. Compártelo: tú ganas (${state.loyaltyConfig.referrerBenefit}) y tu amigo gana (${state.loyaltyConfig.referredBenefit}) 😃`;
          const svMsg = fillTemplate('encuesta', { nombre: c.name, sabores: c.favorite, total: '', fecha: todayISO(), hora: '' });
          return `
            <div class="card stack-sm" style="${c.inactive ? 'border-color:var(--warn);' : ''}">
              <div class="row-between">
                <div><div class="fw-bold">${esc(c.name)} <span class="badge st-en_preparacion">${segNames[cSeg]}</span></div><div class="text-xs muted">${esc(c.colonia || c.zone)} · ${esc(c.phone || 'Sin número')}</div></div>
                ${resp.replied ? `<span class="badge st-entregado">Respondió (${esc(resp.date)})</span>` : (c.inactive ? `<span class="badge st-pendiente">${c.daysAgo}d sin pedir</span>` : `<span class="badge st-entregado">Activo</span>`)}
              </div>
              <div class="row-between text-xs" style="background:var(--surface-2); padding:8px 10px; border-radius:10px;">
                <span>Pedidos: <strong>${c.orderCount}</strong></span>
                <span>Total: <strong style="color:var(--vino);">${money(c.totalSpent)}</strong></span>
                <span>Favorito: <strong>${esc(c.favorite)}</strong></span>
              </div>
              <div class="card-tight stack-sm" style="background:var(--surface-2); border-radius:10px; border:1px solid var(--border);">
                <div class="row-between text-xs">
                  <strong>Tarjeta de sellos (${Math.min(goal, availStamps)}/${goal})</strong>
                  ${readyReward ? `<button type="button" class="btn btn-xs btn-ok" data-claim-reward="${esc(c.key)}">Canjear dip 250g gratis</button>` : `<span class="muted">Canjeados: ${claimed}</span>`}
                </div>
                <div class="stamp-row">${dots}</div>
                <div class="row-between text-xs">
                  <span>Referido: <strong>${esc(refCode)}</strong></span>
                  <div style="display:flex; gap:4px;">
                    <button type="button" class="btn btn-xs btn-outline" data-copy-ref="${esc(refCode)}">Copiar</button>
                    ${hasPhone ? `<a href="${waLink(c.phone, refMsg)}" target="_blank" rel="noopener" class="btn btn-xs btn-outline">Código WA</a>` : ''}
                  </div>
                </div>
              </div>
              <div class="field"><label>Nota libre</label><input type="text" class="input" style="min-height:36px; font-size:12px;" placeholder="Preferencias del cliente..." value="${esc(c.note)}" data-act="client-note" data-key="${esc(c.key)}" /></div>
              <div style="display:flex; gap:6px; justify-content:space-between; flex-wrap:wrap;">
                <button type="button" class="btn btn-xs ${resp.replied ? 'btn-ok' : 'btn-outline'}" data-toggle-replied="${esc(c.key)}">${resp.replied ? 'Respondió ✓' : 'Marcar respuesta'}</button>
                <div style="display:flex; gap:6px;">
                  ${hasPhone ? `<a href="${waLink(c.phone, svMsg)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">Encuesta WA</a>` : ''}
                  ${hasPhone ? `<a href="${waLink(c.phone, reactMsg)}" target="_blank" rel="noopener" class="btn btn-sm btn-wa">${c.inactive ? 'Reactivar WA' : 'WhatsApp'}</a>` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('');
      };
      document.getElementById('crmSegmentTabs').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-crm]'); if (!b) return;
        state.crmSegment = b.dataset.crm; saveState(); renderClientsWithLoyalty();
      });
      document.getElementById('crmQuickReactTpl').addEventListener('input', (e) => {
        state.waTemplates.reactivacion = e.target.value; saveState();
      });
      document.getElementById('clientsList').addEventListener('click', (e) => {
        const rBtn = e.target.closest('button[data-toggle-replied]'); if (!rBtn) return;
        const k = rBtn.dataset.toggleReplied;
        const cur = state.reactivationResponses[k] && state.reactivationResponses[k].replied;
        state.reactivationResponses[k] = { replied: !cur, date: !cur ? todayISO() : '' };
        saveState(); renderClientsWithLoyalty(); toast(!cur ? 'Respuesta de reactivación registrada' : 'Marca removida');
      });
      // ---- 5. PRECIOS POR TEMPORADA ALTA ----
      function renderSeasonalPricesList() {
        const list = state.seasonalPrices || [];
        document.getElementById('seasonalPricesList').innerHTML = list.length === 0
          ? `<div class="text-xs muted">Sin reglas de temporada alta configuradas (se usan los precios base todo el año).</div>`
          : list.map(r => `
            <div class="row-between card-tight" style="background:var(--surface-2); border-radius:10px; ${r.active ? 'border:1.5px solid var(--vino);' : ''}">
              <div>
                <div class="fw-bold text-sm">${esc(r.name)} <span class="badge ${r.active ? 'st-entregado' : ''}">${r.active ? 'Activa' : 'Inactiva'}</span></div>
                <div class="text-xs muted">Vigencia: ${esc(r.start)} al ${esc(r.end)} · 250g $${r.p250} · 1/2kg $${r.p500} · 1kg $${r.p1000} · Combo $${r.pCombo}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-xs ${r.active ? 'btn-outline' : 'btn-ok'}" data-toggle-sp="${esc(r.id)}">${r.active ? 'Pausar' : 'Activar'}</button>
                <button type="button" class="btn btn-xs btn-danger" data-del-sp="${esc(r.id)}">Borrar</button>
              </div>
            </div>
          `).join('');
      }
      document.getElementById('btnAddSeasonalPrice').addEventListener('click', () => {
        const name = document.getElementById('spName').value.trim();
        const start = document.getElementById('spStart').value;
        const end = document.getElementById('spEnd').value;
        if (!name || !start || !end) { toast('Completa nombre y fechas de vigencia'); return; }
        pushUndo();
        state.seasonalPrices.push({
          id: 'sp-' + Date.now(), name, start, end,
          p250: parseFloat(document.getElementById('sp250').value) || 55,
          p500: parseFloat(document.getElementById('sp500').value) || 110,
          p1000: parseFloat(document.getElementById('sp1000').value) || 220,
          pCombo: parseFloat(document.getElementById('spCombo').value) || 220,
          active: true,
        });
        document.getElementById('spName').value = '';
        saveState(); renderSeasonalPricesList(); toast('Regla de precio por temporada guardada');
      });
      document.getElementById('seasonalPricesList').addEventListener('click', (e) => {
        const tog = e.target.closest('button[data-toggle-sp]');
        if (tog) {
          const it = state.seasonalPrices.find(r => r.id === tog.dataset.toggleSp);
          if (it) { it.active = !it.active; saveState(); renderSeasonalPricesList(); toast(it.active ? 'Tarifa de temporada activada' : 'Tarifa pausada (precio base vigente)'); }
          return;
        }
        const del = e.target.closest('button[data-del-sp]');
        if (del) { pushUndo(); state.seasonalPrices = state.seasonalPrices.filter(r => r.id !== del.dataset.delSp); saveState(); renderSeasonalPricesList(); }
      });
      // ---- 6. TABLERO DE METAS (EN HISTORIAL) ----
      const _origRenderHistorial = renderHistorial;
      renderHistorial = function () {
        _origRenderHistorial();
        const mStats = gatherRangeStats(30, 0);
        const goal = Math.max(500, Number(state.monthlyGoal) || 10000);
        const pct = Math.min(100, Math.round((mStats.revenue / goal) * 100));
        const avgTicket = mStats.orders > 0 ? mStats.revenue / mStats.orders : 0;
        const dirs = buildClientDirectory();
        const repeatRate = dirs.length > 0 ? Math.round((dirs.filter(c => c.orderCount >= 2).length / dirs.length) * 100) : 0;
        const flavorCnt = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        const startISO = addDaysISO(todayISO(), -29);
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          if (dt >= startISO) {
            const p = computeDayCombined(d);
            DISPLAY_FLAVORS.forEach(f => { flavorCnt[f.id] += p.flavors[f.id].labels; });
          }
        });
        const bestFid = Object.entries(flavorCnt).sort((a, b) => b[1] - a[1])[0][0];
        const bestName = (DISPLAY_FLAVORS.find(f => f.id === bestFid) || {}).name || 'Xcatik';
        const el = document.getElementById('goalsDashboardStrip');
        if (el) {
          el.innerHTML = `
            <div class="stat-pill"><div class="s-lbl">Avance meta mes</div><div class="s-val" style="color:var(--vino);">${pct}%</div><div class="text-xs muted">${money(mStats.revenue)} / ${money(goal)}</div></div>
            <div class="stat-pill"><div class="s-lbl">Ticket promedio</div><div class="s-val">${money(avgTicket)}</div><div class="text-xs muted">${mStats.orders} pedido(s)</div></div>
            <div class="stat-pill"><div class="s-lbl">Tasa de recompra</div><div class="s-val" style="color:var(--ok);">${repeatRate}%</div><div class="text-xs muted">Clientes con 2+ pedidos</div></div>
            <div class="stat-pill"><div class="s-lbl">Mejor sabor (30 d)</div><div class="s-val" style="font-size:15px;">${esc(bestName)}</div><div class="text-xs muted">${flavorCnt[bestFid]} pzas</div></div>
          `;
        }
      };
      // =========================================================================
      // V9 USABILITY: DAILY PULSE, INLINE CARD EDITING, GLOBAL SEARCH,
      //               SMART DEFAULTS & MOBILE FIXED BOTTOM BAR
      // =========================================================================
      function getMostSoldFlavorId() {
        const cnt = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        Object.values(state.days || {}).forEach(d => {
          const p = computeDayCombined(d);
          DISPLAY_FLAVORS.forEach(f => { cnt[f.id] += p.flavors[f.id].labels; });
        });
        return Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0] || 'xcatik';
      }
      function applySmartOrderDefaults() {
        const payEl = document.getElementById('fPayment');
        if (payEl && !payEl.value) payEl.value = state.lastPaymentMethod || 'Efectivo';
        const topId = getMostSoldFlavorId();
        const topName = (DISPLAY_FLAVORS.find(f => f.id === topId) || {}).name || 'Xcatik';
        const qBtn = document.getElementById('btnQuickTopFlavor');
        if (qBtn) { qBtn.textContent = `+1 ${topName} 250g (${money(listPrice('s250'))})`; qBtn.dataset.fid = topId; }
      }
      function renderDailyPulseBar() {
        const day = getDay(state.activeDate);
        const p = currentHoyProduction();
        const quick=state.hoySubMode==='quick';
        const toMake = quick ? p : computeProductionFromOrders(day.orders.filter(o=>['pendiente','en_preparacion'].includes(o.status)));
        const stops=day.orders.filter(o=>o.zone!=='Recoge en Chenkú' && !['entregado','pagado'].includes(o.status)).length;
        const date = new Date(state.activeDate+'T12:00:00');
        document.getElementById('dateTitle').textContent = date.toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'');
        document.getElementById('todayJump').classList.toggle('hidden',state.activeDate===todayISO());
        document.getElementById('dailyPulseBar').innerHTML=`
          <div><span>${quick?'Estimado':'Ventas'}</span><strong>${money(p.totalRevenue)}</strong></div>
          <div><span>${quick?'Vasos':'Por cobrar'}</span><strong>${quick?p.cups.total:money(p.unpaidAmount)}</strong></div>
          <button id="makeToday"><span>Por preparar</span><strong>${fmtLiters(toMake.totalLiters)}</strong></button>
          <button id="routeToday"><span>Envíos</span><strong>${stops} <small>→</small></strong></button>`;
        document.getElementById('routeToday').onclick=()=>switchView('ruta');
        document.getElementById('makeToday').onclick=()=>document.getElementById('outFlavors').parentElement.scrollIntoView({block:'start'});
      }

      // Hook Daily Pulse + Smart Defaults + Mobile Bottom Nav into renderCurrentView
      const _origRenderCurrentView = renderCurrentView;
      renderCurrentView = function () {
        _origRenderCurrentView();
        if (state.activeView === 'hoy') {
          renderDailyPulseBar();
          applySmartOrderDefaults();
        }
        document.querySelectorAll('#mobileBottomNav .mb-tab').forEach(b => {
          b.classList.toggle('active', b.dataset.group === VIEW_GROUPS[state.activeView]);
        });
      };
      // Mobile Bottom Nav clicks
      document.getElementById('mobileBottomNav').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-mbview]'); if (!b) return;
        switchView(b.dataset.mbview);
      });
      // 1-Tap Express Order Chips in New Order Form
      document.getElementById('btnQuick1Combo').addEventListener('click', () => {
        orderForm.combo = (parseInt(orderForm.combo, 10) || 0) + 1;
        document.getElementById('fCombo').value = orderForm.combo;
        updateOrderFormValidation(false);
        toast('+1 Kilo combinado agregado al pedido');
      });
      document.getElementById('btnQuickTopFlavor').addEventListener('click', (e) => {
        const fid = e.currentTarget.dataset.fid || getMostSoldFlavorId();
        orderForm.matrix[fid].s250 = (parseInt(orderForm.matrix[fid].s250, 10) || 0) + 1;
        renderOrderFormSteppers('orderFormFlavors', orderForm, 'of');
        updateOrderFormValidation(false);
        toast('+1 dip 250g agregado');
      });
      // Track last used payment method for smart defaults
      document.getElementById('fPayment').addEventListener('change', (e) => {
        if (e.target.value) { state.lastPaymentMethod = e.target.value; saveState(true); }
      });
      // 1-Tap "Entregado" + Inline +/- Quantity Steppers + Inline Field Edits on Order Cards
      document.addEventListener('click', (e) => {
        const delivBtn = e.target.closest('button[data-act="mark-delivered"]');
        if (delivBtn) {
          const arr = delivBtn.dataset.scope === 'season' ? state.season.orders : getDay(state.activeDate).orders;
          const ord = arr.find(o => o.id === delivBtn.dataset.id);
          if (!ord) return;
          pushUndo();
          ord.status = 'entregado';
          renderCurrentView(); saveState();
          toast(`${ord.client} marcado como entregado`, true);
          return;
        }
        const iqBtn = e.target.closest('button[data-iq-id]');
        if (iqBtn) {
          const arr = iqBtn.dataset.iqScope === 'season' ? state.season.orders : getDay(state.activeDate).orders;
          const ord = arr.find(o => o.id === iqBtn.dataset.iqId);
          if (!ord) return;
          const delta = Number(iqBtn.dataset.iqD);
          pushUndo();
          if (delta < 0 && orderMetrics(ord).cups <= (iqBtn.dataset.iqType === 'combo' ? 4 : 1)) {
            undoStack.pop(); toast('Para quitar la última pieza, usa Más → Borrar pedido.'); return;
          }
          returnStock(ord);
          if (iqBtn.dataset.iqType === 'combo') {
            ord.combo = Math.max(0, (parseInt(ord.combo, 10) || 0) + delta);
          } else {
            const f = iqBtn.dataset.iqF, s = iqBtn.dataset.iqS;
            if (!ord.matrix[f]) ord.matrix[f] = { s250: 0, s500: 0, s1000: 0 };
            ord.matrix[f][s] = Math.max(0, (parseInt(ord.matrix[f][s], 10) || 0) + delta);
          }
          ord.deposit = Math.min(ord.deposit || 0, orderMetrics(ord).rev);
          takeStock(ord);
          renderCurrentView(); saveState();
          toast('Cantidad actualizada al instante', true);
        }
      });
      document.addEventListener('change', (e) => {
        const el = e.target.closest('[data-il-id]');
        if (!el) return;
        const arr = el.dataset.ilScope === 'season' ? state.season.orders : getDay(state.activeDate).orders;
        const ord = arr.find(o => o.id === el.dataset.ilId);
        if (!ord) return;
        const field = el.dataset.ilField;
        pushUndo();
        if (field === 'deposit') ord.deposit = Math.min(orderMetrics(ord).rev, Math.max(0, Number(el.value) || 0));
        else ord[field] = el.value;
        renderCurrentView(); saveState();
        toast('Cambio guardado', true);
      });
      // ---- 5. BUSCADOR GLOBAL INSTANTÁNEO (CLIENTES, PEDIDOS, INSUMOS Y FUNCIONES) ----
      const gsInp = document.getElementById('globalSearchInput');
      const gsDrop = document.getElementById('globalSearchDrop');
      let gsResults = [];
      function runGlobalSearch(raw) {
        const q = (raw || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!q) { gsDrop.classList.add('hidden'); return; }
        const matches = [];
        // 1. Orders across days
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          (d.orders || []).forEach(o => {
            const hay = `${o.client} ${o.colonia} ${o.phone} ${describeOrderItems(o)}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            if (hay.includes(q)) {
              matches.push({ tag: 'Pedido', label: `${o.client} (${dt}) · ${money(orderMetrics(o).rev)}`, go: () => { state.activeDate = dt; switchView('hoy'); } });
            }
          });
        });
        // 2. Clients
        buildClientDirectory().forEach(c => {
          const hay = `${c.name} ${c.phone} ${c.colonia}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (hay.includes(q)) {
            matches.push({ tag: 'Cliente', label: `${c.name} · ${c.colonia || c.zone} (${c.orderCount} ped.)`, go: () => { state.cliSubMode = 'dir'; switchView('clientes'); document.getElementById('clientSearch').value = c.name; renderClientsWithLoyalty(); } });
          }
        });
        // 3. Inventory & Ingredients
        Object.entries(state.ingredientStock || {}).forEach(([id, it]) => {
          if (it.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)) {
            matches.push({ tag: 'Insumo', label: `${it.name} (${it.stock} ${it.unit})`, go: () => { state.invSubMode = 'stock'; switchView('inventario'); } });
          }
        });
        // 4. Functions
        FEATURE_INDEX.forEach(f => {
          if ((f.title + ' ' + f.keys).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)) {
            matches.push({ tag: 'Función', label: f.title, go: () => { if (f.action) f.action(); else { if (f.sub) f.sub(); if (f.view) switchView(f.view); } } });
          }
        });
        gsResults = matches.slice(0, 10);
        gsDrop.innerHTML = gsResults.length === 0
          ? `<div class="text-xs muted" style="padding:6px;">Sin resultados para "${esc(raw)}".</div>`
          : gsResults.map((m, idx) => `<button type="button" class="gs-item" data-gs-idx="${idx}"><span>${esc(m.label)}</span><span class="badge">${esc(m.tag)}</span></button>`).join('');
        gsDrop.classList.remove('hidden');
      }
      gsInp.addEventListener('input', (e) => runGlobalSearch(e.target.value));
      gsDrop.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-gs-idx]'); if (!b) return;
        const item = gsResults[Number(b.dataset.gsIdx)];
        gsDrop.classList.add('hidden'); gsInp.value = '';
        if (item && item.go) item.go();
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.global-search-wrap')) gsDrop.classList.add('hidden');
      });
      // Boot
      updateOfflineIndicator();
      applyLanguageAndFont();
      applyHighContrast();
      applyRolePermissions();
      syncCostsFromRecipes();
      generateRecurringForDate(state.activeDate, true);
      const hasAnyPin = Boolean(state.pin || state.rolePins.dueno);
      if (hasAnyPin) {
        document.getElementById('pinOverlay').classList.remove('hidden');
      }
      // === V10 VISUAL CLEANUP WIRING ===
      function enhanceMobileTables() {
        document.querySelectorAll('.table-wrap table').forEach(tbl => {
          const headers = Array.from(tbl.querySelectorAll('thead th')).map(th => th.textContent.trim());
          if (!headers.length) return;
          tbl.querySelectorAll('tbody tr').forEach(tr => {
            Array.from(tr.children).forEach((td, idx) => {
              if (td.tagName === 'TD' && headers[idx]) td.setAttribute('data-label', headers[idx]);
            });
          });
        });
      }
      // Wire sub-nav buttons (max 2 taps to any grouped view)
      document.querySelectorAll('#subNavBar .sub-nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.dataset.subview) switchView(btn.dataset.subview);
        });
      });
      // Wire + Nuevo pedido toggle drawer
      const btnToggleNewOrder = document.getElementById('btnToggleNewOrder');
      const newOrderDrawer = document.getElementById('newOrderDrawer');
      if (btnToggleNewOrder && newOrderDrawer) {
        btnToggleNewOrder.addEventListener('click', () => {
          state.hoySubMode = 'orders';
          document.getElementById('panelQuick').classList.add('hidden');
          document.getElementById('panelOrders').classList.remove('hidden');
          const willOpen = newOrderDrawer.classList.contains('hidden');
          newOrderDrawer.classList.toggle('hidden', !willOpen);
          btnToggleNewOrder.textContent = willOpen ? 'Cerrar formulario' : '+ Nuevo pedido';
          if (willOpen) {
            const fc = document.getElementById('fClient');
            if (fc) fc.focus({preventScroll:true});
            newOrderDrawer.scrollIntoView({block:'start'});
          }
        });
      }
      // Auto-close discreet <details class="more-menu / card-more-menu"> on item click or outside click
      document.addEventListener('click', (e) => {
        const openMenus = document.querySelectorAll('details.more-menu[open], details.card-more-menu[open]');
        openMenus.forEach(menu => {
          if (!menu.contains(e.target)) {
            menu.removeAttribute('open');
          } else if (e.target.closest('.more-item')) {
            menu.removeAttribute('open');
          }
        });
      });
      // Re-label mobile tables whenever DOM updates inside main
      const mainEl = document.querySelector('main');
      if (mainEl && typeof MutationObserver !== 'undefined') {
        let mtTimer = null;
        new MutationObserver(() => {
          clearTimeout(mtTimer);
          mtTimer = setTimeout(enhanceMobileTables, 40);
        }).observe(mainEl, { childList: true, subtree: true });
      }
      // =========================================================================
      // V11 MODULES: PHOTO CAPTURE, VOICE COMMANDS, DRIVER MODE (PIN), QR LABELS,
      // AUTO RECONCILIATION, SCENARIO SIMULATOR, WEEKLY DRAG&DROP AGENDA, SILENT ALERTS
      // =========================================================================
      // --- HELPER: RESOLVE RELATIVE SPANISH WEEKDAY TO ISO DATE ---
      function resolveSpanishDatePhrase(txt) {
        const clean = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const base = new Date(state.activeDate + 'T12:00:00');
        if (clean.includes('pasado manana')) { base.setDate(base.getDate() + 2); return base.toISOString().slice(0, 10); }
        if (clean.includes('manana')) { base.setDate(base.getDate() + 1); return base.toISOString().slice(0, 10); }
        if (clean.includes('hoy')) return todayISO();
        const days = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
        for (let i = 0; i < days.length; i++) {
          if (clean.includes(days[i])) {
            const diff = (i - base.getDay() + 7) % 7 || 7;
            base.setDate(base.getDate() + diff);
            return base.toISOString().slice(0, 10);
          }
        }
        return state.activeDate;
      }
      // --- 1. CAPTURA DESDE FOTO O CAPTURA DE PANTALLA ---
      function buildPhotoCaptureForm() {
        const wrap = document.getElementById('pcFlavorsGrid');
        if (!wrap) return;
        wrap.innerHTML = DISPLAY_FLAVORS.map(f => `
          <div class="row-between" style="gap:6px; font-size:12px;">
            <strong style="min-width:96px;">${f.name}</strong>
            <label>250g <input type="number" min="0" value="0" class="input pc-qty" data-f="${f.id}" data-s="s250" style="width:52px; padding:4px; text-align:center;" /></label>
            <label>½kg <input type="number" min="0" value="0" class="input pc-qty" data-f="${f.id}" data-s="s500" style="width:52px; padding:4px; text-align:center;" /></label>
            <label>1kg <input type="number" min="0" value="0" class="input pc-qty" data-f="${f.id}" data-s="s1000" style="width:52px; padding:4px; text-align:center;" /></label>
          </div>
        `).join('');
      }
      function updatePhotoCaptureTotal() {
        const combo = parseInt(document.getElementById('pcCombo').value, 10) || 0;
        const matrix = emptyMatrix();
        document.querySelectorAll('.pc-qty').forEach(inp => {
          matrix[inp.dataset.f][inp.dataset.s] = Math.max(0, parseInt(inp.value, 10) || 0);
        });
        const dt = document.getElementById('pcDate').value || state.activeDate;
        const m = orderMetrics({ combo, matrix, date: dt });
        document.getElementById('pcTotalPreview').textContent = money(m.rev);
        return { combo, matrix, dt, m };
      }
      function openPhotoCaptureModal() {
        buildPhotoCaptureForm();
        document.getElementById('pcClient').value = '';
        document.getElementById('pcPhone').value = '';
        document.getElementById('pcColonia').value = '';
        document.getElementById('pcCombo').value = '0';
        document.getElementById('pcDate').value = state.activeDate;
        document.getElementById('photoQuickText').value = '';
        updatePhotoCaptureTotal();
        document.getElementById('photoCaptureModal').classList.remove('hidden');
      }
      document.getElementById('btnOpenPhotoCapture').addEventListener('click', openPhotoCaptureModal);
      document.getElementById('btnClosePhotoCapture').addEventListener('click', () => document.getElementById('photoCaptureModal').classList.add('hidden'));
      document.getElementById('photoCaptureModal').addEventListener('input', (e) => {
        if (e.target.id === 'pcCombo' || e.target.id === 'pcDate' || e.target.classList.contains('pc-qty')) updatePhotoCaptureTotal();
      });
      document.getElementById('inputOrderPhoto').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const box = document.getElementById('photoPreviewBox');
          let img = box.querySelector('img');
          if (!img) { img = document.createElement('img'); box.prepend(img); }
          img.src = reader.result;
          img.alt = 'Vista previa de pedido';
          toast('Imagen cargada. Revisa o transcribe el pedido a la derecha.');
        };
        reader.readAsDataURL(file);
      });
      document.getElementById('btnParsePhotoText').addEventListener('click', () => {
        const txt = document.getElementById('photoQuickText').value.trim();
        if (!txt) { toast('Escribe o pega el texto de la captura primero.'); return; }
        const parsed = parseWhatsAppOrderText(txt);
        document.getElementById('pcCombo').value = parsed.combo || 0;
        DISPLAY_FLAVORS.forEach(f => SIZES.forEach(s => {
          const el = document.querySelector(`.pc-qty[data-f="${f.id}"][data-s="${s.id}"]`);
          if (el) el.value = (parsed.matrix[f.id] && parsed.matrix[f.id][s.id]) || 0;
        }));
        if (parsed.colonia) document.getElementById('pcColonia').value = parsed.colonia;
        document.getElementById('pcDate').value = resolveSpanishDatePhrase(txt);
        const nameMatch = txt.match(/(?:de|cliente|para)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/);
        if (nameMatch && !document.getElementById('pcClient').value) document.getElementById('pcClient').value = nameMatch[1].trim();
        updatePhotoCaptureTotal();
        toast('Campos prellenados. Revisa y guarda.');
      });
      document.getElementById('btnSavePhotoOrder').addEventListener('click', () => {
        const client = document.getElementById('pcClient').value.trim();
        if (!client) { toast('Escribe el nombre del cliente.'); return; }
        const { combo, matrix, dt, m } = updatePhotoCaptureTotal();
        if (m.cups <= 0) { toast('Agrega al menos 1 pieza o kilo combinado.'); return; }
        pushUndo();
        const day = getDay(dt);
        day.orders.unshift({
          id: uid(), client,
          phone: document.getElementById('pcPhone').value.trim(),
          colonia: document.getElementById('pcColonia').value.trim(),
          address: '', time: '', zone: 'Mérida (envío)',
          payment: state.lastPaymentMethod || 'Efectivo',
          deposit: 0, channel: 'WhatsApp', status: 'pendiente',
          combo, matrix, date: dt, createdAt: Date.now()
        });
        takeStock(getDay(dt).orders[0]); state.activeDate = dt;
        document.getElementById('photoCaptureModal').classList.add('hidden');
        renderCurrentView(); saveState();
        toast(`Pedido de ${client} guardado para ${dt}`);
      });
      // --- 2. COMANDOS DE VOZ CON CONFIRMACIÓN VISUAL ---
      let pendingVoiceAction = null;
      function interpretVoiceCommand(raw) {
        const txt = (raw || '').trim();
        const norm = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const box = document.getElementById('voiceCmdPreview');
        if (!txt) return;
        pendingVoiceAction = null;
        // A) Consulta: cuánto llevo vendido hoy
        if (norm.includes('cuanto') && (norm.includes('vendido') || norm.includes('llevo') || norm.includes('venta') || norm.includes('ingreso'))) {
          const day = getDay(state.activeDate);
          const tot = day.orders.reduce((s, o) => s + orderMetrics(o).rev, 0);
          const pend = day.orders.filter(o => o.status !== 'pagado').reduce((s, o) => s + orderMetrics(o).balance, 0);
          box.classList.remove('hidden');
          box.innerHTML = `
            <div class="fw-bold text-sm">Resumen de ventas (${state.activeDate})</div>
            <div class="text-sm">Llevas <strong>${money(tot)}</strong> en <strong>${day.orders.length} pedido(s)</strong>. Por cobrar: <strong>${money(pend)}</strong>.</div>
          `;
          return;
        }
        // B) Marcar entregado / pagado
        if (norm.includes('marca') || norm.includes('marcar')) {
          const targetStatus = norm.includes('pagado') ? 'pagado' : 'entregado';
          const mName = txt.match(/(?:de|a)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ\s]{2,30})$/i);
          const q = (mName ? mName[1] : txt.replace(/marca[r]?|entregado|pagado|el|la|pedido|de/gi, '')).trim().toLowerCase();
          const day = getDay(state.activeDate);
          const found = day.orders.find(o => o.client.toLowerCase().includes(q));
          box.classList.remove('hidden');
          if (!found) {
            box.innerHTML = `<div class="text-xs muted">No encontré un pedido hoy que coincida con "${esc(q || txt)}".</div>`;
            return;
          }
          pendingVoiceAction = () => {
            pushUndo();
            found.status = targetStatus;
            renderCurrentView(); saveState();
            toast(`Pedido de ${found.client} marcado como ${targetStatus}`);
          };
          box.innerHTML = `
            <div class="fw-bold text-sm">Confirmar comando de voz</div>
            <div class="text-sm">Cambiar pedido de <strong>${esc(found.client)}</strong> (${money(orderMetrics(found).rev)}) a estado <strong>${targetStatus.toUpperCase()}</strong>.</div>
            <div style="display:flex; gap:8px;">
              <button id="btnConfirmVoiceCmd" type="button" class="btn btn-sm btn-primary">Confirmar y aplicar</button>
              <button id="btnCancelVoiceCmd" type="button" class="btn btn-sm btn-outline">Cancelar</button>
            </div>
          `;
          return;
        }
        // C) Agregar pedido hablado
        const parsed = parseWhatsAppOrderText(txt);
        const dt = resolveSpanishDatePhrase(txt);
        const nameM = txt.match(/(?:pedido\s+de|para|de)\s+([A-ZÁÉÍÓÚÑa-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑa-záéíóúñ]+)?)/i);
        let clientName = nameM ? nameM[1].replace(/\b(un|una|dos|tres|kilo|vaso|ajo|xcatik|chipotle|queso)\b.*$/i, '').trim() : 'Cliente voz';
        if (!clientName) clientName = 'Cliente voz';
        const m = orderMetrics({ zone: parsed.zone, combo: parsed.combo, matrix: parsed.matrix, date: dt });
        box.classList.remove('hidden');
        if (m.cups === 0) {
          box.innerHTML = `<div class="text-xs muted">No detecté sabores ni cantidades en "${esc(txt)}". Prueba: "agrega pedido de Doña Mary, un kilo de ajo para el miércoles".</div>`;
          return;
        }
        pendingVoiceAction = () => {
          pushUndo();
          getDay(dt).orders.unshift({
            id: uid(), client: clientName, phone: '', colonia: parsed.colonia || '',
            address: '', time: parsed.time || '', zone: parsed.zone || 'Mérida (envío)',
            payment: state.lastPaymentMethod || 'Efectivo', deposit: 0, channel: 'WhatsApp',
            status: 'pendiente', combo: parsed.combo, matrix: parsed.matrix, date: dt, createdAt: Date.now()
          });
          takeStock(getDay(dt).orders[0]); state.activeDate = dt;
          renderCurrentView(); saveState();
          toast(`Pedido de ${clientName} agregado para ${dt}`);
        };
        box.innerHTML = `
          <div class="fw-bold text-sm">Confirmar nuevo pedido por voz</div>
          <div class="text-sm"><strong>${esc(clientName)}</strong> · Fecha: <strong>${dt}</strong> · Total: <strong>${money(m.rev)}</strong> (${m.cups} vaso/s)</div>
          <div style="display:flex; gap:8px;">
            <button id="btnConfirmVoiceCmd" type="button" class="btn btn-sm btn-primary">Confirmar y agregar</button>
            <button id="btnCancelVoiceCmd" type="button" class="btn btn-sm btn-outline">Cancelar</button>
          </div>
        `;
      }
      document.getElementById('btnToggleVoiceCmd').addEventListener('click', () => {
        document.getElementById('voiceCmdDrawer').classList.toggle('hidden');
      });
      document.getElementById('btnCloseVoiceCmd').addEventListener('click', () => {
        document.getElementById('voiceCmdDrawer').classList.add('hidden');
      });
      document.getElementById('btnParseVoiceCmd').addEventListener('click', () => {
        interpretVoiceCommand(document.getElementById('txtVoiceCmdInput').value);
      });
      document.getElementById('voiceCmdDrawer').addEventListener('click', (e) => {
        const sBtn = e.target.closest('button[data-vsample]');
        if (sBtn) {
          document.getElementById('txtVoiceCmdInput').value = sBtn.dataset.vsample;
          interpretVoiceCommand(sBtn.dataset.vsample);
          return;
        }
        if (e.target.id === 'btnConfirmVoiceCmd' && pendingVoiceAction) {
          const fn = pendingVoiceAction; pendingVoiceAction = null;
          document.getElementById('voiceCmdPreview').classList.add('hidden');
          document.getElementById('txtVoiceCmdInput').value = '';
          fn();
        }
        if (e.target.id === 'btnCancelVoiceCmd') {
          pendingVoiceAction = null;
          document.getElementById('voiceCmdPreview').classList.add('hidden');
        }
      });
      document.getElementById('btnStartVoiceCmd').addEventListener('click', () => {
        if(window.DipsAndroid) return window.DipsAndroid.dictate(true);
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { toast('Tu navegador no soporta micrófono directo; escribe el comando en el cuadro.'); return; }
        const rec = new SR();
        rec.lang = 'es-MX'; rec.interimResults = false; rec.maxAlternatives = 1;
        toast('Escuchando comando...');
        rec.onresult = (ev) => {
          const spoken = ev.results[0][0].transcript;
          document.getElementById('txtVoiceCmdInput').value = spoken;
          interpretVoiceCommand(spoken);
        };
        rec.onerror = () => toast('No se pudo escuchar el comando. Intenta de nuevo.');
        rec.start();
      });
      // --- 3. MODO REPARTIDOR CON PIN ---
      let driverUnlocked = false;
      function openDriverMode() {
        const ov = document.getElementById('driverModeOverlay');
        ov.classList.remove('hidden');
        document.getElementById('driverDateTitle').textContent = `Ruta del ${state.activeDate}`;
        const pinSet = (state.rolePins && state.rolePins.repartidor && /^\d{4}$/.test(state.rolePins.repartidor));
        document.getElementById('driverPinHint').textContent = pinSet
          ? 'Ingresa el PIN de repartidor (4 dígitos) para abrir tu ruta del día.'
          : 'Define un PIN de 4 dígitos para el repartidor distinto al del dueño.';
        document.getElementById('driverPinInput').value = '';
        document.getElementById('driverPinError').classList.add('hidden');
        document.getElementById('driverPinGate').classList.toggle('hidden', driverUnlocked);
        document.getElementById('driverRouteContent').classList.toggle('hidden', !driverUnlocked);
        if (driverUnlocked) renderDriverStops();
      }
      function renderDriverStops() {
        const day = getDay(state.activeDate);
        const stops = day.orders.filter(o => o.zone !== 'Recoge en Chenkú').sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
        const pend = stops.filter(o => o.status !== 'entregado' && o.status !== 'pagado');
        const cashDue = stops.filter(o => o.status !== 'pagado').reduce((s, o) => s + orderMetrics(o).balance, 0);
        document.getElementById('driverSummaryLine').textContent = `${pend.length} por entregar de ${stops.length} parada(s)`;
        document.getElementById('driverCashLine').textContent = `Por cobrar: ${money(cashDue)}`;
        const list = document.getElementById('driverStopsList');
        if (!stops.length) {
          list.innerHTML = `<div class="card text-sm muted" style="text-align:center;">No hay entregas a domicilio programadas hoy.</div>`;
          return;
        }
        list.innerHTML = stops.map(o => {
          const m = orderMetrics(o);
          const done = (o.status === 'entregado' || o.status === 'pagado');
          const cleanTel = String(o.phone || '').replace(/[^\d+]/g, '');
          const mapQ = encodeURIComponent(`${o.address || ''} ${o.colonia || ''} Mérida Yucatán`.trim());
          return `
            <div class="driver-stop ${done ? 'done' : ''}">
              <div class="row-between">
                <div>
                  <strong style="font-size:15px;">${esc(o.client)}</strong>
                  <div class="text-xs muted">${esc(o.colonia || o.zone)}${o.address ? ' — ' + esc(o.address) : ''}${o.time ? ' · ' + esc(o.time) : ''}</div>
                </div>
                <div style="text-align:right;">
                  <strong style="font-size:16px; color:var(--vino);">${money(m.balance > 0 ? m.balance : m.rev)}</strong>
                  <div class="text-xs muted">${o.status === 'pagado' ? 'Pagado' : (o.payment || 'Por cobrar')}</div>
                </div>
              </div>
              <div class="text-xs muted">${esc(describeOrderItems(o))}</div>
              <div class="driver-actions">
                ${cleanTel ? `<a href="tel:${cleanTel}" class="btn btn-sm btn-outline" style="text-align:center;">Llamar</a>` : `<span class="btn btn-sm btn-outline" style="opacity:0.45; text-align:center;">Sin teléfono</span>`}
                <a href="https://www.google.com/maps/search/?api=1&query=${mapQ}" target="_blank" rel="noopener" class="btn btn-sm btn-outline" style="text-align:center;">Abrir Maps</a>
                <button type="button" class="btn btn-sm btn-ok" data-drv-act="pay-cash" data-id="${o.id}">Cobrar Efectivo</button>
                <button type="button" class="btn btn-sm btn-outline" data-drv-act="pay-trans" data-id="${o.id}">Cobrar Transf.</button>
                <button type="button" class="btn btn-sm btn-primary" style="grid-column:span 2;" data-drv-act="delivered" data-id="${o.id}">${done ? 'Entregado ✓' : 'Marcar entregado'}</button>
              </div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('btnOpenDriverMode').addEventListener('click', openDriverMode);
      document.getElementById('btnOpenDriverFromRoute').addEventListener('click', openDriverMode);
      document.getElementById('btnUnlockDriver').addEventListener('click', () => {
        const val = document.getElementById('driverPinInput').value.trim();
        if (!/^\d{4}$/.test(val)) {
          const er = document.getElementById('driverPinError');
          er.textContent = 'Ingresa 4 dígitos.'; er.classList.remove('hidden'); return;
        }
        state.rolePins = state.rolePins || {};
        if (!/^\d{4}$/.test(state.rolePins.repartidor || '')) {
          if(val===state.pin || val===state.rolePins.produccion){toast('Elige un PIN diferente para reparto.');return;}
          state.rolePins.repartidor = val; saveState();
        }
        if (val !== state.rolePins.repartidor) {
          const er = document.getElementById('driverPinError');
          er.textContent = 'PIN incorrecto.'; er.classList.remove('hidden'); return;
        }
        driverUnlocked = true;
        document.getElementById('driverPinGate').classList.add('hidden');
        document.getElementById('driverRouteContent').classList.remove('hidden');
        renderDriverStops();
      });
      document.getElementById('btnExitDriverMode').addEventListener('click', () => {
        const ownerPin = (state.rolePins && state.rolePins.dueno) || state.pin || '';
        if (driverUnlocked && /^\d{4}$/.test(ownerPin)) {
          document.getElementById('driverExitPinInput').value = '';
          document.getElementById('driverExitPinBox').classList.remove('hidden');
          document.getElementById('driverExitPinInput').focus();
          return;
        }
        driverUnlocked = false;
        document.getElementById('driverExitPinBox').classList.add('hidden');
        document.getElementById('driverModeOverlay').classList.add('hidden');
        renderCurrentView();
      });
      document.getElementById('btnCancelExitDriver').addEventListener('click', () => {
        document.getElementById('driverExitPinBox').classList.add('hidden');
      });
      document.getElementById('btnConfirmExitDriver').addEventListener('click', () => {
        const ownerPin = (state.rolePins && state.rolePins.dueno) || state.pin || '';
        const entered = document.getElementById('driverExitPinInput').value.trim();
        if (entered !== ownerPin) { toast('PIN de Dueño incorrecto.'); return; }
        driverUnlocked = false;
        document.getElementById('driverExitPinBox').classList.add('hidden');
        document.getElementById('driverModeOverlay').classList.add('hidden');
        renderCurrentView();
      });
      document.getElementById('driverStopsList').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-drv-act]'); if (!b) return;
        const ord = getDay(state.activeDate).orders.find(o => o.id === b.dataset.id);
        if (!ord) return;
        pushUndo();
        if (b.dataset.drvAct === 'pay-cash') { ord.payment = 'Efectivo'; ord.status = 'pagado'; toast(`Cobrado en efectivo: ${ord.client}`); }
        if (b.dataset.drvAct === 'pay-trans') { ord.payment = 'Transferencia'; ord.status = 'pagado'; toast(`Cobrado por transferencia: ${ord.client}`); }
        if (b.dataset.drvAct === 'delivered') { ord.status = ord.status === 'pagado' ? 'pagado' : 'entregado'; toast(`Entregado: ${ord.client}`); }
        saveState(); renderDriverStops();
      });
      // --- 4. ETIQUETAS IMPRIMIBLES CON QR POR PEDIDO / LOTE ---
      function encodeLabelPayload(obj) {
        return `Dips de Doña Conchy\n${obj.kind} · ${String(obj.title).slice(0,80)}\n${obj.flavors}\nElaboración: ${obj.prod}\nFecha registrada: ${obj.exp}`;
      }
      function renderQRLabelsGrid() {
        const src = document.getElementById('qrLabelSource').value;
        const grid = document.getElementById('qrLabelsPreviewGrid');
        let items = [];
        if (src === 'orders') {
          items = getDay(state.activeDate).orders.map(o => ({
            title: o.client,
            flavors: describeOrderItems(o),
            prod: o.date || state.activeDate,
            exp: addDaysISO(o.date || state.activeDate, 14),
            kind: 'Pedido'
          }));
        } else {
          items = (state.lots || []).filter(b => (b.remLiters || 0) > 0).map(b => {
            const fl = FLAVORS.find(x => x.id === b.flavor);
            return {
              title: `Lote ${b.code || b.id.slice(0, 6)}`,
              flavors: `${fl ? fl.name : b.flavor} (${fmtLiters(b.remLiters)})`,
              prod: b.date || state.activeDate,
              exp: b.expiry || addDaysISO(b.date || state.activeDate, 14),
              kind: 'Lote'
            };
          });
        }
        if (!items.length) {
          grid._qrItems = []; grid.innerHTML = `<div class="text-xs muted" style="padding:12px;">No hay ${src === 'orders' ? 'pedidos hoy' : 'lotes activos'} para generar etiquetas QR.</div>`;
          return;
        }
        grid.innerHTML = items.map((it, idx) => `
          <div class="qr-label-card">
            <canvas id="qrLblCanvas_${idx}" width="84" height="84" style="width:84px; height:84px; flex-shrink:0;"></canvas>
            <div style="flex:1; min-width:0; font-size:11.5px; line-height:1.35;">
              <div style="font-weight:800; color:#6D1F2F;">Dips de Doña Conchy</div>
              <div style="font-weight:700;">${esc(it.title)}</div>
              <div>${esc(it.flavors)}</div>
              <div style="color:#666; font-size:10.5px;">Elab: ${it.prod} · Cad: ${it.exp}</div>
              <button type="button" class="btn btn-xs btn-outline mt-1 no-print" data-qr-preview="${idx}">Ver detalle QR</button>
            </div>
          </div>
        `).join('');
        items.forEach((it, idx) => {
          const cv = document.getElementById(`qrLblCanvas_${idx}`);
          if (cv) drawQRToCanvas(cv, encodeLabelPayload(it));
        });
        grid._qrItems = items;
      }
      function showQRLabelDetail(it) {
        document.getElementById('qrLabelDetailBody').innerHTML = `
          <div class="text-sm"><strong>${esc(it.kind || 'Etiqueta')}:</strong> ${esc(it.title)}</div>
          <div class="text-sm"><strong>Sabores:</strong> ${esc(it.flavors)}</div>
          <div class="text-sm"><strong>Fecha de producción:</strong> ${esc(it.prod)}</div>
          <div class="text-sm"><strong>Caducidad (refrigerado):</strong> ${esc(it.exp)}</div>
          <div class="text-xs muted">Dips de Doña Conchy · Chenkú, Mérida · WA __DISPLAY__</div>
        `;
        document.getElementById('qrLabelDetailModal').classList.remove('hidden');
      }
      document.getElementById('lblTabClassic').addEventListener('click', () => {
        document.getElementById('lblTabClassic').classList.add('active');
        document.getElementById('lblTabQR').classList.remove('active');
        document.getElementById('lblPanelClassic').classList.remove('hidden');
        document.getElementById('lblPanelQR').classList.add('hidden');
      });
      document.getElementById('lblTabQR').addEventListener('click', () => {
        document.getElementById('lblTabQR').classList.add('active');
        document.getElementById('lblTabClassic').classList.remove('active');
        document.getElementById('lblPanelQR').classList.remove('hidden');
        document.getElementById('lblPanelClassic').classList.add('hidden');
        renderQRLabelsGrid();
      });
      document.getElementById('qrLabelSource').addEventListener('change', renderQRLabelsGrid);
      document.getElementById('qrLabelsPreviewGrid').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-qr-preview]'); if (!b) return;
        const items = document.getElementById('qrLabelsPreviewGrid')._qrItems || [];
        const it = items[Number(b.dataset.qrPreview)];
        if (it) showQRLabelDetail(it);
      });
      document.getElementById('btnCloseQrDetail').addEventListener('click', () => document.getElementById('qrLabelDetailModal').classList.add('hidden'));
      document.getElementById('btnPrintQRLabels').addEventListener('click', () => {
        const items = document.getElementById('qrLabelsPreviewGrid')._qrItems || [];
        if (!items.length) { toast('No hay etiquetas QR para imprimir.'); return; }
        const cards = items.map((it, idx) => {
          const cv = document.getElementById(`qrLblCanvas_${idx}`);
          const src = cv ? cv.toDataURL('image/png') : '';
          return `<div style="border:1.5px dashed #6D1F2F;border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;break-inside:avoid;">
            <img src="${src}" width="84" height="84" />
            <div style="font-size:12px;line-height:1.35;">
              <strong style="color:#6D1F2F;">Dips de Doña Conchy</strong><br/>
              <strong>${esc(it.title)}</strong><br/>${esc(it.flavors)}<br/>
              <span style="color:#555;font-size:11px;">Elab: ${it.prod} · Cad: ${it.exp}</span><br/>
              <span style="font-size:10px;">Mantener refrigerado</span>
            </div>
          </div>`;
        }).join('');
        printCustomMarkup(`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px">${cards}</div>`);
      });
      // Check URL hash on load for scanned QR label (#etiqueta=...)
      if (window.location.hash && window.location.hash.startsWith('#etiqueta=')) {
        try {
          const b64 = window.location.hash.slice('#etiqueta='.length);
          const obj = JSON.parse(decodeURIComponent(escape(atob(b64))));
          showQRLabelDetail(obj);
        } catch (err) { /* ignore invalid hash */ }
      }
      // --- 5. CONCILIACIÓN AUTOMÁTICA DE PAGOS (3 VÍAS) ---
      function renderAutoReconciliation() {
        const wrap = document.getElementById('reconAutoMatchWrap');
        if (!wrap) return;
        const txs = (state.bankTransfers || []).map(t => ({ ...t, matched: false }));
        const orders = [];
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          (d.orders || []).forEach(o => {
            if (o.payment === 'Transferencia' || o.status === 'pagado') {
              orders.push({ dt, ord: o, rev: orderMetrics(o).rev, matched: false });
            }
          });
        });
        const exact = [], diffs = [];
        orders.forEach(item => {
          const cname = item.ord.client.toLowerCase().trim();
          // 1) Exact match by amount & name/date
          let hit = txs.find(t => !t.matched && Math.abs(Number(t.amount) - item.rev) < 0.01 && (t.date === item.dt || (t.ref || '').toLowerCase().includes(cname)));
          if (hit) { hit.matched = true; item.matched = true; exact.push({ item, tx: hit }); return; }
          // 2) Name or date match with amount difference
          let near = txs.find(t => !t.matched && ((t.ref || '').toLowerCase().includes(cname) && cname.length >= 3));
          if (near) { near.matched = true; item.matched = true; diffs.push({ item, tx: near, delta: Number(near.amount) - item.rev }); }
        });
        const unlinkedTx = txs.filter(t => !t.matched);
        const unpaidOrders = orders.filter(i => !i.matched && i.ord.payment === 'Transferencia');
        wrap.innerHTML = `
          <div class="grid-4">
            <div class="kpi-box" style="background:var(--surface-2); border:1px solid var(--border);"><span class="k-lbl">Conciliados</span><span class="k-val" style="color:var(--ok);">${exact.length}</span></div>
            <div class="kpi-box" style="background:var(--surface-2); border:1px solid var(--border);"><span class="k-lbl">Pagos sin pedido</span><span class="k-val" style="color:var(--warn);">${unlinkedTx.length}</span></div>
            <div class="kpi-box" style="background:var(--surface-2); border:1px solid var(--border);"><span class="k-lbl">Pedidos sin pago</span><span class="k-val" style="color:var(--danger);">${unpaidOrders.length}</span></div>
            <div class="kpi-box" style="background:var(--surface-2); border:1px solid var(--border);"><span class="k-lbl">Dif. de importe</span><span class="k-val" style="color:var(--vino);">${diffs.length}</span></div>
          </div>
          ${diffs.length ? `<div class="stack-sm"><div class="text-xs fw-bold" style="color:var(--vino);">DIFERENCIAS DE IMPORTE</div>${diffs.map(d => `<div class="sa-item"><span><strong>${esc(d.item.ord.client)}</strong> (${d.item.dt}): Pedido ${money(d.item.rev)} vs Banco ${money(d.tx.amount)}</span><strong style="color:${d.delta >= 0 ? 'var(--ok)' : 'var(--danger)'};">${d.delta >= 0 ? '+' : ''}${money(d.delta)}</strong></div>`).join('')}</div>` : ''}
          ${unlinkedTx.length ? `<div class="stack-sm"><div class="text-xs fw-bold" style="color:var(--warn);">PAGOS SIN PEDIDO</div>${unlinkedTx.map(t => `<div class="sa-item"><span>${esc(t.date)} · ${esc(t.ref || 'Sin referencia')}</span><strong>${money(t.amount)}</strong></div>`).join('')}</div>` : ''}
          ${unpaidOrders.length ? `<div class="stack-sm"><div class="text-xs fw-bold" style="color:var(--danger);">PEDIDOS CON TRANSFERENCIA SIN ABONO REGISTRADO</div>${unpaidOrders.slice(0, 8).map(i => `<div class="sa-item"><span>${esc(i.dt)} · <strong>${esc(i.ord.client)}</strong></span><strong>${money(i.rev)}</strong></div>`).join('')}</div>` : ''}
          ${!diffs.length && !unlinkedTx.length && !unpaidOrders.length ? `<div class="text-xs muted">Todo cuadrado: sin diferencias ni pagos pendientes por conciliar.</div>` : ''}
        `;
      }
      document.getElementById('btnRunAutoRecon').addEventListener('click', renderAutoReconciliation);
      document.getElementById('costSubRecon').addEventListener('click', () => setTimeout(renderAutoReconciliation, 30));
      document.getElementById('btnAddReconTx').addEventListener('click', () => setTimeout(renderAutoReconciliation, 30));
      // --- 6. SIMULADOR DE ESCENARIOS CON ELASTICIDAD HISTÓRICA ---
      function renderScenarioSimulator() {
        const p250 = Number(document.getElementById('scP250').value) || 50;
        const p500 = Number(document.getElementById('scP500').value) || 100;
        const p1000 = Number(document.getElementById('scP1000').value) || 200;
        const elast = Number(document.getElementById('scElast').value);
        document.getElementById('scElastVal').textContent = elast.toFixed(2);
        // Compute baseline monthly volume from history (fallback 160 eq250/mo)
        let histDays = 0, hist250 = 0, hist500 = 0, hist1000 = 0;
        Object.values(state.days || {}).forEach(d => {
          if ((d.orders || []).length) {
            histDays++;
            d.orders.forEach(o => {
              hist1000 += (parseInt(o.combo, 10) || 0);
              DISPLAY_FLAVORS.forEach(f => {
                const fm = (o.matrix && o.matrix[f.id]) || {};
                hist250 += parseInt(fm.s250, 10) || 0;
                hist500 += parseInt(fm.s500, 10) || 0;
                hist1000 += parseInt(fm.s1000, 10) || 0;
              });
            });
          }
        });
        const scale = histDays >= 3 ? (30 / histDays) : 1;
        const base250 = histDays >= 3 ? Math.round(hist250 * scale) : 80;
        const base500 = histDays >= 3 ? Math.round(hist500 * scale) : 20;
        const base1000 = histDays >= 3 ? Math.round(hist1000 * scale) : 25;
        const avgCost250 = 29; // approx unit cost per 250g eq
        const baseRev = base250 * 50 + base500 * 100 + base1000 * 200;
        const baseCost = (base250 + base500 * 2 + base1000 * 4) * avgCost250;
        const baseProf = baseRev - baseCost;
        const pct250 = (p250 - 50) / 50;
        const pct500 = (p500 - 100) / 100;
        const pct1000 = (p1000 - 200) / 200;
        const sim250 = Math.max(0, Math.round(base250 * (1 + elast * pct250)));
        const sim500 = Math.max(0, Math.round(base500 * (1 + elast * pct500)));
        const sim1000 = Math.max(0, Math.round(base1000 * (1 + elast * pct1000)));
        const simRev = sim250 * p250 + sim500 * p500 + sim1000 * p1000;
        const simCost = (sim250 + sim500 * 2 + sim1000 * 4) * avgCost250;
        const simProf = simRev - simCost;
        const dRev = simRev - baseRev;
        const dProf = simProf - baseProf;
        const pctRev = baseRev > 0 ? ((dRev / baseRev) * 100).toFixed(1) : '0.0';
        const pctProf = baseProf > 0 ? ((dProf / baseProf) * 100).toFixed(1) : '0.0';
        document.getElementById('scResultGrid').innerHTML = `
          <div class="card-tight"><div class="text-xs muted">Ingreso mensual est.</div><div style="font-size:19px; font-weight:800;">${money(simRev)}</div><div class="text-xs" style="color:${dRev >= 0 ? 'var(--ok)' : 'var(--danger)'};">${dRev >= 0 ? '+' : ''}${money(dRev)} (${pctRev}%) vs actual</div></div>
          <div class="card-tight"><div class="text-xs muted">Ganancia neta est.</div><div style="font-size:19px; font-weight:800; color:var(--vino);">${money(simProf)}</div><div class="text-xs" style="color:${dProf >= 0 ? 'var(--ok)' : 'var(--danger)'};">${dProf >= 0 ? '+' : ''}${money(dProf)} (${pctProf}%)</div></div>
          <div class="card-tight"><div class="text-xs muted">Volumen mensual est.</div><div style="font-size:19px; font-weight:800;">${sim250 + sim500 + sim1000} pzas</div><div class="text-xs muted">Base actual: ${base250 + base500 + base1000} pzas</div></div>
        `;
        document.getElementById('scInsightLine').textContent = dProf >= 0
          ? `Con elasticidad ${elast.toFixed(2)}, este ajuste mejora tu ganancia estimada en ${money(dProf)}/mes incluso vendiendo menos piezas. Tus precios reales no han sido modificados.`
          : `Con elasticidad ${elast.toFixed(2)}, la caída estimada en volumen reduciría la ganancia en ${money(Math.abs(dProf))}/mes. Prueba un aumento menor o por temporada.`;
      }
      ['scP250', 'scP500', 'scP1000', 'scElast'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', renderScenarioSimulator);
      });
      document.getElementById('panelCostSim').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-scen]'); if (!b) return;
        const sc = b.dataset.scen;
        if (sc === 'k220') { document.getElementById('scP250').value = 50; document.getElementById('scP500').value = 100; document.getElementById('scP1000').value = 220; }
        if (sc === 'p55') { document.getElementById('scP250').value = 55; document.getElementById('scP500').value = 100; document.getElementById('scP1000').value = 200; }
        if (sc === 'both') { document.getElementById('scP250').value = 55; document.getElementById('scP500').value = 110; document.getElementById('scP1000').value = 220; }
        if (sc === 'reset') { document.getElementById('scP250').value = 50; document.getElementById('scP500').value = 100; document.getElementById('scP1000').value = 200; }
        renderScenarioSimulator();
      });
      document.getElementById('costSubSim').addEventListener('click', () => setTimeout(renderScenarioSimulator, 30));
      // --- 7. AGENDA DE PRODUCCIÓN SEMANAL CON DRAG & DROP ---
      let weekOffset = 0;
      function getWeekDates(offsetWeeks) {
        const base = new Date(state.activeDate + 'T12:00:00');
        const dayOfWeek = base.getDay(); // 0=Dom
        const mondayDiff = (dayOfWeek === 0 ? -6 : 1 - dayOfWeek) + (offsetWeeks * 7);
        base.setDate(base.getDate() + mondayDiff);
        const arr = [];
        const names = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
        for (let i = 0; i < 7; i++) {
          const d = new Date(base); d.setDate(base.getDate() + i);
          arr.push({ iso: d.toISOString().slice(0, 10), label: `${names[i]} ${d.getDate()}` });
        }
        return arr;
      }
      function moveOrderBetweenDates(orderId, fromDate, toDate) {
        if (!orderId || fromDate === toDate) return;
        const src = getDay(fromDate);
        const idx = src.orders.findIndex(o => o.id === orderId);
        if (idx === -1) return;
        pushUndo();
        const [ord] = src.orders.splice(idx, 1);
        ord.date = toDate; lockPrice(ord);
        getDay(toDate).orders.push(ord);
        saveState();
        renderWeeklyAgenda();
        toast(`Pedido de ${ord.client} movido al ${toDate}`, true);
      }
      function renderWeeklyAgenda() {
        const grid = document.getElementById('weekAgendaGrid');
        if (!grid) return;
        const days = getWeekDates(weekOffset);
        document.getElementById('weekRangeTitle').textContent = `${days[0].iso} al ${days[6].iso}`;
        state.closedDays = state.closedDays || {};
        grid.innerHTML = days.map(d => {
          const dayObj = getDay(d.iso);
          const isClosed = !!state.closedDays[d.iso];
          let totLiters = 0;
          const flvL = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
          dayObj.orders.forEach(o => {
            const m = orderMetrics(o); totLiters += m.liters;
            FLAVORS.forEach(f => { flvL[f.id] += (m.litersByFlavor && m.litersByFlavor[f.id]) || 0; });
          });
          const prodLine = FLAVORS.filter(f => flvL[f.id] > 0).map(f => `${f.name.split(' ')[0]} ${flvL[f.id].toFixed(2)}L`).join(' · ');
          const moveOpts = days.map(td => `<option value="${td.iso}" ${td.iso === d.iso ? 'selected' : ''}>${td.label}</option>`).join('');
          return `
            <div class="week-col ${isClosed ? 'closed-day' : ''}" data-drop-date="${d.iso}">
              <div class="row-between">
                <strong style="font-size:13px;">${d.label}</strong>
                <button type="button" class="btn btn-xs btn-outline" data-toggle-closed="${d.iso}">${isClosed ? 'Cerrado' : 'Abierto'}</button>
              </div>
              <div class="text-xs muted">${dayObj.orders.length} ped. · <strong>${totLiters.toFixed(2)} L</strong></div>
              ${prodLine ? `<div class="text-xs" style="color:var(--vino);">${esc(prodLine)}</div>` : ''}
              <div class="stack-sm">
                ${dayObj.orders.map(o => `
                  <div class="week-order-chip" draggable="true" data-drag-id="${o.id}" data-drag-from="${d.iso}">
                    <div class="fw-bold">${esc(o.client)}</div>
                    <div class="text-xs muted">${money(orderMetrics(o).rev)}${o.time ? ' · ' + esc(o.time) : ''}</div>
                    <select class="inline-ctrl mt-1" style="width:100%; font-size:11px;" data-move-id="${o.id}" data-move-from="${d.iso}" aria-label="Mover pedido de ${esc(o.client)}">${moveOpts}</select>
                  </div>
                `).join('') || `<div class="text-xs muted" style="opacity:0.7;">Sin entregas</div>`}
              </div>
            </div>
          `;
        }).join('');
      }
      document.getElementById('calSubWeek').addEventListener('click', () => {
        document.getElementById('panelCalGrid').classList.add('hidden');
        document.getElementById('panelWeeklyAgenda').classList.remove('hidden');
        renderWeeklyAgenda();
      });
      document.getElementById('calSubMonth').addEventListener('click', () => {
        document.getElementById('panelWeeklyAgenda').classList.add('hidden');
        document.getElementById('panelCalGrid').classList.remove('hidden');
      });
      document.getElementById('calSubRecur').addEventListener('click', () => document.getElementById('panelWeeklyAgenda').classList.add('hidden'));
      document.getElementById('calSubRem').addEventListener('click', () => document.getElementById('panelWeeklyAgenda').classList.add('hidden'));
      document.getElementById('btnWeekPrev').addEventListener('click', () => { weekOffset--; renderWeeklyAgenda(); });
      document.getElementById('btnWeekNext').addEventListener('click', () => { weekOffset++; renderWeeklyAgenda(); });
      const wag = document.getElementById('weekAgendaGrid');
      wag.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-toggle-closed]'); if (!b) return;
        const iso = b.dataset.toggleClosed;
        state.closedDays = state.closedDays || {};
        state.closedDays[iso] = !state.closedDays[iso];
        saveState(); renderWeeklyAgenda();
      });
      wag.addEventListener('change', (e) => {
        const sel = e.target.closest('select[data-move-id]'); if (!sel) return;
        moveOrderBetweenDates(sel.dataset.moveId, sel.dataset.moveFrom, sel.value);
      });
      wag.addEventListener('dragstart', (e) => {
        const chip = e.target.closest('.week-order-chip'); if (!chip) return;
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: chip.dataset.dragId, from: chip.dataset.dragFrom }));
      });
      wag.addEventListener('dragover', (e) => {
        const col = e.target.closest('.week-col'); if (!col) return;
        e.preventDefault(); col.classList.add('drag-over');
      });
      wag.addEventListener('dragleave', (e) => {
        const col = e.target.closest('.week-col'); if (col) col.classList.remove('drag-over');
      });
      wag.addEventListener('drop', (e) => {
        const col = e.target.closest('.week-col'); if (!col) return;
        e.preventDefault(); col.classList.remove('drag-over');
        try {
          const data = JSON.parse(e.dataTransfer.getData('text/plain'));
          moveOrderBetweenDates(data.id, data.from, col.dataset.dropDate);
        } catch (err) { /* ignore */ }
      });
      // --- 8. CENTRO DE ALERTAS AGRUPADO Y SILENCIOSO (SIN VENTANAS EMERGENTES) ---
      let silencedAlertKeys = {};
      function collectActionableAlerts() {
        const groups = { lotes: [], insumos: [], pedidos: [] };
        const nowMs = new Date(todayISO() + 'T12:00:00').getTime();
        // Lotes por caducar <= 3 días
        (state.lots || []).forEach(b => {
          if ((b.remLiters || 0) <= 0 || !b.expiry) return;
          const daysLeft = Math.ceil((new Date(b.expiry + 'T12:00:00').getTime() - nowMs) / 86400000);
          if (daysLeft <= 3) {
            const key = 'lot_' + b.id;
            if (!silencedAlertKeys[key]) groups.lotes.push({ key, text: `Lote ${b.flavor} (${fmtLiters(b.remLiters)}) caduca en ${daysLeft <= 0 ? 'hoy' : daysLeft + ' día(s)'}`, go: () => { state.invSubMode = 'lots'; switchView('inventario'); } });
          }
        });
        // Insumos bajo mínimo
        Object.entries(state.ingredientStock || {}).forEach(([id, it]) => {
          if (Number(it.stock) <= Number(it.min || 0)) {
            const key = 'ing_' + id;
            if (!silencedAlertKeys[key]) groups.insumos.push({ key, text: `${it.name}: ${it.stock} ${it.unit} (mín. ${it.min})`, go: () => { state.invSubMode = 'stock'; switchView('inventario'); } });
          }
        });
        // Pedidos sin confirmar / pendientes de hoy
        getDay(state.activeDate).orders.forEach(o => {
          if (o.status === 'pendiente') {
            const key = 'ord_' + o.id;
            if (!silencedAlertKeys[key]) groups.pedidos.push({ key, text: `${o.client} — ${money(orderMetrics(o).rev)} (sin confirmar)`, go: () => switchView('hoy') });
          }
        });
        return groups;
      }
      function renderSilentAlertCenter() {
        const g = collectActionableAlerts();
        const total = g.lotes.length + g.insumos.length + g.pedidos.length;
        const badge = document.getElementById('silentAlertsBadge');
        if (badge) {
          badge.textContent = total;
          badge.classList.toggle('hidden', total === 0);
        }
        const body = document.getElementById('silentAlertsBody');
        if (!body) return;
        if (total === 0) {
          body.innerHTML = `<div class="text-xs muted" style="padding:10px 0; text-align:center;">Sin alertas pendientes. Todo al día.</div>`;
          return;
        }
        const renderGrp = (title, arr) => !arr.length ? '' : `
          <div class="sa-group-title"><span>${title}</span><span>${arr.length}</span></div>
          ${arr.map(a => `<div class="sa-item"><span>${esc(a.text)}</span><div style="display:flex; gap:4px; flex-shrink:0;"><button type="button" class="btn btn-xs btn-outline" data-sa-go="${a.key}">Ver</button><button type="button" class="btn btn-xs btn-ghost" data-sa-dim="${a.key}" title="Silenciar">×</button></div></div>`).join('')}
        `;
        body.innerHTML = renderGrp('Lotes por caducar', g.lotes) + renderGrp('Insumos bajos', g.insumos) + renderGrp('Pedidos sin confirmar', g.pedidos);
        body._alertMap = {};
        [...g.lotes, ...g.insumos, ...g.pedidos].forEach(a => { body._alertMap[a.key] = a; });
      }
      document.getElementById('btnSilentAlerts').addEventListener('click', (e) => {
        e.stopPropagation();
        renderSilentAlertCenter();
        document.getElementById('silentAlertsPopover').classList.toggle('hidden');
      });
      document.getElementById('btnClearSilencedAlerts').addEventListener('click', () => {
        silencedAlertKeys = {}; renderSilentAlertCenter();
      });
      document.getElementById('silentAlertsBody').addEventListener('click', (e) => {
        const go = e.target.closest('button[data-sa-go]');
        if (go) {
          const item = (document.getElementById('silentAlertsBody')._alertMap || {})[go.dataset.saGo];
          document.getElementById('silentAlertsPopover').classList.add('hidden');
          if (item && item.go) item.go();
          return;
        }
        const dim = e.target.closest('button[data-sa-dim]');
        if (dim) { silencedAlertKeys[dim.dataset.saDim] = true; renderSilentAlertCenter(); }
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.silent-bell-wrap')) {
          const p = document.getElementById('silentAlertsPopover');
          if (p) p.classList.add('hidden');
        }
      });
      // Keep silent alert badge fresh on any render
      const _origRenderCurrentViewV11 = renderCurrentView;
      renderCurrentView = function () {
        _origRenderCurrentViewV11();
        renderSilentAlertCenter();
      };
      // =========================================================================
      // V12 MODULES: CAMPAÑAS, TEMPORADAS COMPLETAS, CUPO EN VIVO + ESPERA,
      // FINANZAS PERSONALES, COMPARATIVAS, IMPORT PREVIEW/VERSIONES, OFFLINE + AUTO DARK
      // =========================================================================
      // --- 8. MODO OSCURO AUTOMÁTICO (si el usuario no eligió tema manual) ---
      if (!localStorage.getItem('dips_conchy_theme_manual') && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        if (!state.dark) {
          state.dark = true;
          document.body.classList.add('dark');
        }
      }
      const _themeBtn = document.getElementById('btnThemeToggle');
      if (_themeBtn) {
        _themeBtn.addEventListener('click', () => localStorage.setItem('dips_conchy_theme_manual', '1'));
      }
      // --- 7. MODO SIN CONEXIÓN TOTAL + RECORDATORIO AL RECUPERAR CONEXIÓN ---
      function updateOnlineOfflinePill() {
        const el = document.getElementById('offlineStatusText');
        if (!el) return;
        const pend = Number(state.pendingChangesCount || 0);
        if (!navigator.onLine) {
          el.textContent = pend > 0 ? `Sin conexión · ${pend} local` : 'Sin conexión · Local';
        } else {
          el.textContent = pend > 0 ? `En línea · ${pend} sin respaldar` : 'En línea · Guardado';
        }
      }
      window.addEventListener('offline', () => {
        updateOnlineOfflinePill();
        toast('Modo sin conexión activo: todo sigue funcionando y guardándose localmente.');
      });
      window.addEventListener('online', () => {
        updateOnlineOfflinePill();
        const pend = Number(state.pendingChangesCount || 0);
        if (pend > 0) {
          const t = document.getElementById('toast');
          if (t) {
            t.innerHTML = `<span>Conexión recuperada (${pend} cambio/s locales). ¿Respaldar ahora?</span> <button type="button" id="btnToastBackupNow" class="btn btn-xs btn-gold" style="margin-left:8px;">Respaldar</button>`;
            t.classList.add('show');
            const b = document.getElementById('btnToastBackupNow');
            if (b) b.onclick = () => { t.classList.remove('show'); document.getElementById('btnExportJSON').click(); };
            setTimeout(() => t.classList.remove('show'), 6500);
          }
        }
      });
      // --- 1. CAMPAÑAS Y REACTIVACIÓN ---
      state.campaignsHistory = state.campaignsHistory || [];
      let activeCampaignDraft = [];
      const CAMP_PRESETS = {
        react: '¡Hola {nombre}! 😃 Te extrañamos por aquí. Ya tenemos pedidos abiertos de Dips de Doña Conchy (ajo, xcatik, chipotle y queso de bola, con pan tostado incluido) para entregar el {fecha}. Cerramos pedidos el {cierre}. ¿Te apartamos los tuyos? Para servirle. 💛',
        missed: '¡Hola {nombre}! 😃 Como la vez pasada cerramos cupo, te avisamos primero antes de publicar: ya abrimos pedidos para el {fecha} (cierre {cierre}). ¿Te guardamos tu dip favorito? Para servirle. ✨',
        season: '¡Hola {nombre}! 🎉 Ya está abierta nuestra temporada especial de Dips de Doña Conchy para entregar el {fecha}. Cierre de pedidos: {cierre} (cupo limitado). 250g $50 · 1/2 kg $100 · Kilo o Combinado $200 con pan tostado. Para servirle. 💛'
      };
      function buildCampaignTargets() {
        const seg = document.getElementById('campSegment').value;
        const zf = (document.getElementById('campZoneFilter').value || '').trim().toLowerCase();
        const dir = buildClientDirectory();
        const nowMs = Date.now();
        let list = [];
        if (seg === 'bought') {
          list = dir.filter(c => c.orderCount > 0);
        } else if (seg === 'dormant') {
          list = dir.filter(c => c.lastDate && ((nowMs - new Date(c.lastDate + 'T12:00:00').getTime()) / 86400000) >= 30);
        } else if (seg === 'zone') {
          list = dir.filter(c => !zf || (c.colonia || '').toLowerCase().includes(zf) || (c.zone || '').toLowerCase().includes(zf));
        } else if (seg === 'missed') {
          const wl = (state.waitlist || []).map(w => ({ name: w.client, phone: w.phone || '', colonia: w.flavor, orderCount: 0 }));
          list = wl.length ? wl : dir.slice(0, 6);
        }
        activeCampaignDraft = list.map(c => ({
          name: c.name, phone: c.phone || '', colonia: c.colonia || c.zone || '',
          sent: false, replied: false, ordered: false, amount: 0
        }));
        renderCampaignList();
      }
      function formatCampMsg(tpl, name) {
        const dt = document.getElementById('campDateVar').value || state.activeDate;
        const cl = document.getElementById('campCloseVar').value.trim() || 'pronto';
        return tpl.replace(/\{nombre\}/gi, name || 'amig@').replace(/\{fecha\}/gi, dt).replace(/\{cierre\}/gi, cl);
      }
      function renderCampaignList() {
        const wrap = document.getElementById('campTargetList');
        if (!wrap) return;
        const tpl = document.getElementById('campMsgTpl').value || '';
        const sent = activeCampaignDraft.filter(x => x.sent).length;
        const rep = activeCampaignDraft.filter(x => x.replied).length;
        const ord = activeCampaignDraft.filter(x => x.ordered).length;
        const sales = activeCampaignDraft.reduce((s, x) => s + (x.ordered ? (Number(x.amount) || 0) : 0), 0);
        document.getElementById('campLiveStats').textContent = `${activeCampaignDraft.length} en lista · ${sent} enviados · ${rep} respuestas · ${ord} pedidos (${money(sales)})`;
        if (!activeCampaignDraft.length) {
          wrap.innerHTML = `<div class="text-xs muted">Sin clientes en este segmento. Prueba otro segmento o genera la lista.</div>`;
          return;
        }
        wrap.innerHTML = activeCampaignDraft.map((c, idx) => {
          const msg = formatCampMsg(tpl, c.name);
          const hasPh = String(c.phone || '').replace(/\D/g, '').length >= 7;
          return `
            <div class="camp-row">
              <div style="min-width:160px; flex:1;">
                <strong class="text-sm">${esc(c.name)}</strong>
                <div class="text-xs muted">${esc(c.colonia || 'Mérida')}${c.phone ? ' · ' + esc(c.phone) : ''}</div>
              </div>
              <div class="camp-toggles">
                ${hasPh ? `<a href="${waLink(c.phone, msg)}" target="_blank" rel="noopener" class="btn btn-xs btn-wa" data-camp-wa="${idx}">WhatsApp</a>` : ''}
                <button type="button" class="btn btn-xs btn-outline" data-camp-msgr="${idx}">Messenger</button>
                <button type="button" class="camp-pill ${c.sent ? 'on' : ''}" data-camp-tog="sent" data-idx="${idx}">Enviado</button>
                <button type="button" class="camp-pill ${c.replied ? 'on' : ''}" data-camp-tog="replied" data-idx="${idx}">Respondió</button>
                <button type="button" class="camp-pill ${c.ordered ? 'on' : ''}" data-camp-tog="ordered" data-idx="${idx}">Pidió</button>
                ${c.ordered ? `<input type="number" min="0" step="50" value="${c.amount}" class="inline-ctrl" style="width:68px; text-align:right;" placeholder="$" data-camp-amt="${idx}" />` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
      function renderCampaignHistory() {
        const el = document.getElementById('campHistoryList');
        if (!el) return;
        const hist = state.campaignsHistory || [];
        if (!hist.length) {
          el.innerHTML = `<div class="text-xs muted">Aún no hay campañas guardadas.</div>`;
          return;
        }
        el.innerHTML = hist.map(h => `
          <div class="sa-item">
            <div>
              <strong>${esc(h.name)}</strong> <span class="text-xs muted">(${h.date} · ${esc(h.segment)})</span>
              <div class="text-xs muted">Enviados: ${h.sent} · Respuestas: ${h.replied} · Pedidos: ${h.ordered}</div>
            </div>
            <strong style="color:var(--vino);">${money(h.sales)}</strong>
          </div>
        `).join('');
      }
      document.getElementById('cliSubCamp').addEventListener('click', () => {
        ['cliSubDir', 'cliSubSurveys', 'cliSubTpl', 'cliSubCamp'].forEach(id => document.getElementById(id).classList.toggle('active', id === 'cliSubCamp'));
        ['panelCliDir', 'panelCliSurveys', 'panelCliTpl', 'panelCliCamp'].forEach(id => document.getElementById(id).classList.toggle('hidden', id !== 'panelCliCamp'));
        if (!document.getElementById('campDateVar').value) document.getElementById('campDateVar').value = state.activeDate;
        if (!activeCampaignDraft.length) buildCampaignTargets();
        renderCampaignHistory();
      });
      ['cliSubDir', 'cliSubSurveys', 'cliSubTpl'].forEach(id => {
        document.getElementById(id).addEventListener('click', () => {
          document.getElementById('cliSubCamp').classList.remove('active');
          document.getElementById('panelCliCamp').classList.add('hidden');
        });
      });
      document.getElementById('btnGenCampList').addEventListener('click', buildCampaignTargets);
      document.getElementById('campTplPreset').addEventListener('change', (e) => {
        if (CAMP_PRESETS[e.target.value]) { document.getElementById('campMsgTpl').value = CAMP_PRESETS[e.target.value]; renderCampaignList(); }
      });
      document.getElementById('campTargetList').addEventListener('click', (e) => {
        const tog = e.target.closest('button[data-camp-tog]');
        if (tog) {
          const item = activeCampaignDraft[Number(tog.dataset.idx)];
          if (!item) return;
          const k = tog.dataset.campTog;
          item[k] = !item[k];
          if (k === 'ordered' && item.ordered && !item.amount) item.amount = 200;
          renderCampaignList(); return;
        }
        const waBtn = e.target.closest('a[data-camp-wa]');
        if (waBtn) {
          const item = activeCampaignDraft[Number(waBtn.dataset.campWa)];
          if (item) { item.sent = true; renderCampaignList(); }
          return;
        }
        const msBtn = e.target.closest('button[data-camp-msgr]');
        if (msBtn) {
          const item = activeCampaignDraft[Number(msBtn.dataset.campMsgr)];
          if (!item) return;
          const msg = formatCampMsg(document.getElementById('campMsgTpl').value, item.name);
          item.sent = true; renderCampaignList();
          copyText(msg, `Mensaje copiado para enviar a ${item.name} por Messenger`);
          location.href = 'https://www.facebook.com/profile.php?id=__FACEBOOK__';
        }
      });
      document.getElementById('campTargetList').addEventListener('change', (e) => {
        const amt = e.target.closest('input[data-camp-amt]');
        if (!amt) return;
        const item = activeCampaignDraft[Number(amt.dataset.campAmt)];
        if (item) { item.amount = Math.max(0, Number(amt.value) || 0); renderCampaignList(); }
      });
      document.getElementById('btnSaveCampaignHist').addEventListener('click', () => {
        const sent = activeCampaignDraft.filter(x => x.sent).length;
        const replied = activeCampaignDraft.filter(x => x.replied).length;
        const ordered = activeCampaignDraft.filter(x => x.ordered).length;
        const sales = activeCampaignDraft.reduce((s, x) => s + (x.ordered ? (Number(x.amount) || 0) : 0), 0);
        state.campaignsHistory = state.campaignsHistory || [];
        state.campaignsHistory.unshift({
          id: uid(), date: todayISO(),
          name: document.getElementById('campName').value.trim() || 'Campaña',
          segment: document.getElementById('campSegment').selectedOptions[0].textContent,
          sent, replied, ordered, sales
        });
        saveState(); renderCampaignHistory();
        toast('Campaña guardada en historial');
      });
      // --- 2. TEMPORADAS COMPLETAS (5 PLANTILLAS PRECARGADAS EDITABLES) ---
      const SEASON_TEMPLATES = {
        anio_nuevo: {
          name: 'Año Nuevo 2026', deadline: '2026-12-29', delivery: '2026-12-30', maxPieces: 80,
          post: '🎆 ¡Cierra el año con Dips de Doña Conchy! 💛\nSabores: Ajo, Chile Xcatik, Chipotle y Queso de bola (todos incluyen pan tostado).\n✨ 250 g $50 · 1/2 kg $100 · Kilo o Kilo combinado surtido $200.\n📅 Cierre de pedidos: martes 29 dic · Entrega única: miércoles 30 dic (horario por definir).\n🚗 Envío gratis en Mérida desde 3 piezas (fuera de periférico / Caucel mín. 4).\n📍 Chenkú, Mérida · Pedidos por WhatsApp: __DISPLAY__. ¡Para servirle!',
          react: '¡Hola {nombre}! 🎆 Ya abrimos pedidos de Año Nuevo de Dips de Doña Conchy. Entregamos el miércoles 30 dic y cerramos pedidos el martes 29 dic (cupo limitado). ¿Te apartamos tus favoritos? Para servirle. 💛'
        },
        reyes: {
          name: 'Día de Reyes', deadline: '2027-01-04', delivery: '2027-01-05', maxPieces: 60,
          post: '👑 ¡Acompaña tu Rosca de Reyes con Dips de Doña Conchy! 😃\nSabores: Ajo, Chile Xcatik, Chipotle y Queso de bola con pan tostado incluido.\n✨ 250 g $50 · 1/2 kg $100 · Kilo / Kilo combinado $200.\n📅 Cierre: 4 ene · Entregas: 5 ene. Cupo limitado.\n📍 Chenkú, Mérida · WhatsApp __DISPLAY__. ¡Para servirle!',
          react: '¡Hola {nombre}! 👑 Para la reunión de Rosca de Reyes ya tenemos pedidos abiertos (cierre 4 ene, entregas 5 ene). ¿Te apartamos un kilo combinado o tus sabores favoritos? Para servirle. 💛'
        },
        san_valentin: {
          name: 'San Valentín', deadline: '2027-02-12', delivery: '2027-02-13', maxPieces: 50,
          post: '💘 ¡Comparte sabor este 14 de febrero con Dips de Doña Conchy!\n¡Hecho con amor para ti! Ajo, Xcatik, Chipotle y Queso de bola con pan tostado incluido.\n✨ 250 g $50 · 1/2 kg $100 · Kilo o Combinado $200.\n📅 Cierre: 12 feb · Entregas: 13 feb.\n📍 Chenkú, Mérida · WhatsApp __DISPLAY__. ¡Para servirle!',
          react: '¡Hola {nombre}! 💘 Este San Valentín sorprende con Dips de Doña Conchy. Cerramos pedidos el 12 feb y entregamos el 13 feb. ¿Apartamos los tuyos? Para servirle. 💛'
        },
        madres: {
          name: 'Día de las Madres', deadline: '2027-05-08', delivery: '2027-05-09', maxPieces: 90,
          post: '💐 ¡Consiente a mamá con Dips de Doña Conchy! De mi familia para tu familia. 💛\nAjo, Chile Xcatik, Chipotle y Queso de bola con pan tostado incluido.\n✨ 250 g $50 · 1/2 kg $100 · Kilo / Combinado $200.\n📅 Cierre: 8 mayo · Entregas: 9 mayo (cupo limitado).\n📍 Chenkú, Mérida · WhatsApp __DISPLAY__. ¡Para servirle!',
          react: '¡Hola {nombre}! 💐 Ya abrimos pedidos especiales del Día de las Madres (cierre 8 mayo, entregas 9 mayo). ¿Te apartamos para consentir a mamá? Para servirle. 💛'
        },
        posadas: {
          name: 'Posadas Diciembre', deadline: '2026-12-18', delivery: '2026-12-19', maxPieces: 100,
          post: '🎄 ¡Botana lista para tus posadas con Dips de Doña Conchy! 😃\nAjo, Chile Xcatik, Chipotle y Queso de bola — todos incluyen pan tostado.\n✨ 250 g $50 · 1/2 kg $100 · Kilo o Kilo combinado $200.\n🚗 Envío gratis en Mérida desde 3 piezas (fuera de periférico / Caucel mín. 4).\n📍 Chenkú, Mérida · WhatsApp __DISPLAY__. ¡Para servirle!',
          react: '¡Hola {nombre}! 🎄 ¿Tienes posada esta semana? Ya tenemos agenda abierta de Dips de Doña Conchy (cierre {cierre}, entrega {fecha}). ¡Te los llevamos listos para servir! Para servirle. 💛'
        }
      };
      function loadSeasonTemplate(key) {
        const t = SEASON_TEMPLATES[key]; if (!t) return;
        pushUndo();
        state.season.name = t.name;
        state.season.deadline = t.deadline;
        state.season.deliveryDate = t.delivery;
        state.season.maxPieces = t.maxPieces;
        state.season.postText = t.post;
        state.season.reactText = t.react;
        document.getElementById('seasonPostText').value = t.post;
        document.getElementById('seasonReactText').value = t.react;
        saveState(); renderCurrentView();
        toast(`Plantilla "${t.name}" cargada`);
      }
      document.querySelectorAll('button[data-stpl]').forEach(b => b.addEventListener('click', () => loadSeasonTemplate(b.dataset.stpl)));
      document.getElementById('seasonPostText').addEventListener('input', (e) => { state.season.postText = e.target.value; saveState(); });
      document.getElementById('seasonReactText').addEventListener('input', (e) => { state.season.reactText = e.target.value; saveState(); });
      document.getElementById('btnCopySeasonPost').addEventListener('click', () => copyText(document.getElementById('seasonPostText').value, 'Texto de publicación copiado'));
      document.getElementById('btnCopySeasonReact').addEventListener('click', () => copyText(document.getElementById('seasonReactText').value, 'Mensaje de reactivación copiado'));
      document.getElementById('btnSendSeasonToCamp').addEventListener('click', () => {
        document.getElementById('campName').value = state.season.name || 'Temporada';
        document.getElementById('campDateVar').value = state.season.deliveryDate || state.activeDate;
        document.getElementById('campCloseVar').value = state.season.deadline || '';
        document.getElementById('campMsgTpl').value = document.getElementById('seasonReactText').value || CAMP_PRESETS.season;
        switchView('clientes');
        document.getElementById('cliSubCamp').click();
        toast('Mensaje enviado a Campañas');
      });
      // --- 3. CONTROL DE CUPO EN VIVO POR DÍA Y SABOR + LISTA DE ESPERA ---
      state.dailyFlavorCaps = state.dailyFlavorCaps || { ajo: 24, xcatik: 24, chipotle: 20, queso: 24 };
      state.waitlist = state.waitlist || [];
      function getFlavorUsedToday(dateISO) {
        const used = { ajo: 0, xcatik: 0, chipotle: 0, queso: 0 };
        const day = getDay(dateISO);
        day.orders.forEach(o => {
          const cb = parseInt(o.combo, 10) || 0;
          if (cb > 0) { used.ajo += cb; used.xcatik += cb; used.chipotle += cb; used.queso += cb; }
          DISPLAY_FLAVORS.forEach(f => {
            const fm = (o.matrix && o.matrix[f.id]) || {};
            used[f.id] += (parseInt(fm.s250, 10) || 0) + (parseInt(fm.s500, 10) || 0) * 2 + (parseInt(fm.s1000, 10) || 0) * 4;
          });
        });
        return used;
      }
      function renderLiveQuotaAndWaitlist() {
        const grid = document.getElementById('liveFlavorQuotaGrid');
        if (!grid) return;
        document.getElementById('liveQuotaDateBadge').textContent = state.activeDate;
        const used = getFlavorUsedToday(state.activeDate);
        const fullFlavors = [], availFlavors = [];
        grid.innerHTML = FLAVORS.map(f => {
          const cap = Math.max(1, Number(state.dailyFlavorCaps[f.id]) || 24);
          const u = used[f.id] || 0;
          const pct = Math.min(100, Math.round((u / cap) * 100));
          let dotCls = 'sem-green', stTxt = 'Disponible';
          if (pct >= 100) { dotCls = 'sem-red'; stTxt = 'Lleno'; fullFlavors.push(f.name); }
          else if (pct >= 75) { dotCls = 'sem-amber'; stTxt = 'Casi lleno'; availFlavors.push(f.name); }
          else { availFlavors.push(f.name); }
          return `
            <div class="sem-card">
              <div class="row-between">
                <strong class="text-sm">${f.name}</strong>
                <span class="sem-dot ${dotCls}" title="${stTxt}"></span>
              </div>
              <div class="text-xs muted">${u} / <input type="number" min="1" max="500" value="${cap}" class="inline-ctrl" style="width:48px; padding:1px 4px; text-align:center;" data-fcap="${f.id}" /> pzas · <strong>${stTxt}</strong></div>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${pct >= 100 ? 'var(--danger)' : pct >= 75 ? 'var(--warn)' : 'var(--ok)'};"></div></div>
            </div>
          `;
        }).join('');
        const sug = document.getElementById('liveQuotaSuggestion');
        if (fullFlavors.length) {
          sug.classList.remove('hidden');
          sug.innerHTML = `<span><strong>Cupo lleno en: ${fullFlavors.join(', ')}.</strong> ${availFlavors.length ? 'Sugiere ofrecer: <strong>' + availFlavors.join(', ') + '</strong> o anota al cliente en la lista de espera.' : 'Todos los sabores llenos: anota en lista de espera.'}</span>`;
        } else {
          sug.classList.add('hidden');
        }
        // Waitlist
        const wl = state.waitlist || [];
        document.getElementById('waitlistCountBadge').textContent = `${wl.length} en espera`;
        const wWrap = document.getElementById('waitlistItems');
        if (!wl.length) {
          wWrap.innerHTML = `<div class="text-xs muted">Sin clientes en lista de espera.</div>`;
        } else {
          wWrap.innerHTML = wl.map((w, idx) => {
            const fl = FLAVORS.find(x => x.id === w.flavor);
            const cap = Number(state.dailyFlavorCaps[w.flavor]) || 24;
            const freed = (used[w.flavor] || 0) + (Number(w.qty) || 1) <= cap;
            const hasPh = String(w.phone || '').replace(/\D/g, '').length >= 7;
            const notifyMsg = `¡Hola ${w.client}! 😃 Se liberó lugar para tu dip de ${fl ? fl.name : w.flavor} (${w.qty} pza/s). ¿Te lo apartamos para hoy? Para servirle. 💛`;
            return `
              <div class="sa-item">
                <div>
                  <strong>#${idx + 1} ${esc(w.client)}</strong> · ${fl ? fl.name : w.flavor} (${w.qty} pzas)
                  ${freed ? `<span class="badge st-entregado" style="margin-left:6px;">¡Lugar disponible!</span>` : ''}
                </div>
                <div style="display:flex; gap:5px; flex-wrap:wrap;">
                  ${freed && hasPh ? `<a href="${waLink(w.phone, notifyMsg)}" target="_blank" rel="noopener" class="btn btn-xs btn-wa">Avisar WA</a>` : ''}
                  <button type="button" class="btn btn-xs btn-primary" data-wl-promote="${w.id}">Pasar a pedido</button>
                  <button type="button" class="btn btn-xs btn-outline" data-wl-del="${w.id}">×</button>
                </div>
              </div>
            `;
          }).join('');
        }
      }
      document.getElementById('liveFlavorQuotaGrid').addEventListener('change', (e) => {
        const inp = e.target.closest('input[data-fcap]'); if (!inp) return;
        state.dailyFlavorCaps[inp.dataset.fcap] = Math.max(1, parseInt(inp.value, 10) || 24);
        saveState(); renderLiveQuotaAndWaitlist();
      });
      document.getElementById('btnAddWaitlist').addEventListener('click', () => {
        const client = document.getElementById('wlClient').value.trim();
        if (!client) { toast('Escribe el nombre del cliente.'); return; }
        state.waitlist.push({
          id: uid(), client,
          phone: document.getElementById('wlPhone').value.trim(),
          flavor: document.getElementById('wlFlavor').value,
          qty: Math.max(1, parseInt(document.getElementById('wlQty').value, 10) || 1),
          createdAt: Date.now()
        });
        document.getElementById('wlClient').value = '';
        document.getElementById('wlPhone').value = '';
        saveState(); renderLiveQuotaAndWaitlist();
        toast(`${client} anotado en lista de espera`);
      });
      document.getElementById('waitlistItems').addEventListener('click', (e) => {
        const del = e.target.closest('button[data-wl-del]');
        if (del) {
          state.waitlist = state.waitlist.filter(x => x.id !== del.dataset.wlDel);
          saveState(); renderLiveQuotaAndWaitlist(); return;
        }
        const pro = e.target.closest('button[data-wl-promote]');
        if (pro) {
          const item = state.waitlist.find(x => x.id === pro.dataset.wlPromote);
          if (!item) return;
          pushUndo();
          const mx = emptyMatrix(); mx[item.flavor].s250 = item.qty;
          getDay(state.activeDate).orders.unshift({
            id: uid(), client: item.client, phone: item.phone || '', colonia: '', address: '',
            time: '', zone: 'Mérida (envío)', payment: state.lastPaymentMethod || 'Efectivo',
            deposit: 0, channel: 'WhatsApp', status: 'pendiente', combo: 0, matrix: mx,
            date: state.activeDate, createdAt: Date.now()
          });
          takeStock(getDay(state.activeDate).orders[0]); state.waitlist = state.waitlist.filter(x => x.id !== item.id);
          saveState(); renderCurrentView();
          toast(`${item.client} pasó de lista de espera a pedido de hoy`);
        }
      });
      // --- 4. FINANZAS PERSONALES DEL NEGOCIO ---
      state.personalBiz = state.personalBiz || { ownerSalary: 0, reinvestPct: 20, emergCurrent: 0, emergGoal: 10000, draws: [] };
      function renderPersonalBizFinances() {
        const pb = state.personalBiz;
        document.getElementById('pfOwnerSalary').value = pb.ownerSalary;
        document.getElementById('pfReinvestPct').value = pb.reinvestPct;
        document.getElementById('pfEmergCurrent').value = pb.emergCurrent;
        document.getElementById('pfEmergGoal').value = pb.emergGoal;
        const pct = Math.min(100, Math.round(((Number(pb.emergCurrent) || 0) / Math.max(1, Number(pb.emergGoal) || 1)) * 100));
        document.getElementById('pfEmergPctLabel').textContent = `${money(pb.emergCurrent)} / ${money(pb.emergGoal)} (${pct}%)`;
        document.getElementById('pfEmergBar').style.width = pct + '%';
        // Compute monthly net profit & cash available
        const cf = state.cashFlow || { cashHand: 0, bank: 0, fixed30: 0 };
        const totalLiquid = (Number(cf.cashHand) || 0) + (Number(cf.bank) || 0);
        const fixed30 = Number(cf.fixed30) || 0;
        const monthPrefix = todayISO().slice(0, 7);
        let monthRev = 0, monthProfit = 0;
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          if (dt.startsWith(monthPrefix)) {
            (d.orders || []).forEach(o => {
              const m = orderMetrics(o);
              monthRev += m.rev;
              monthProfit += Math.max(0, m.rev - m.eq250 * 29);
            });
          }
        });
        const drawsThisMonth = (pb.draws || []).filter(x => (x.date || '').startsWith(monthPrefix)).reduce((s, x) => s + (Number(x.amount) || 0), 0);
        const reinvestAmt = Math.round(monthProfit * ((Number(pb.reinvestPct) || 0) / 100));
        const emergGap = Math.max(0, (Number(pb.emergGoal) || 0) - (Number(pb.emergCurrent) || 0));
        const emergSuggested = Math.min(emergGap, Math.round(monthProfit * 0.1));
        const operationalBase = Math.max(totalLiquid, monthProfit);
        const safeWithdraw = Math.max(0, Math.round(operationalBase - fixed30 - reinvestAmt - emergSuggested - drawsThisMonth));
        const badge = document.getElementById('pfSafeWithdrawBadge');
        badge.textContent = `Retiro seguro este mes: ${money(safeWithdraw)}`;
        badge.className = safeWithdraw > 0 ? 'badge st-entregado' : 'badge st-pendiente';
        document.getElementById('pfSafeReportBox').innerHTML = `
          <div><strong>¿Cuánto puedo sacar este mes sin afectar la operación?</strong> Hasta <strong>${money(safeWithdraw)}</strong>.<br/>
          <span class="text-xs">Base disponible (${money(operationalBase)}) − Gastos fijos (${money(fixed30)}) − Reinversión ${pb.reinvestPct}% (${money(reinvestAmt)}) − Aporte emergencia (${money(emergSuggested)}) − Ya retirado este mes (${money(drawsThisMonth)}).</span></div>
        `;
        const dList = document.getElementById('pfDrawsList');
        dList.innerHTML = !(pb.draws || []).length
          ? `<div class="text-xs muted">Sin retiros personales registrados aún.</div>`
          : pb.draws.slice(0, 8).map(d => `<div class="sa-item"><span>${esc(d.date)} · ${esc(d.note)}</span><strong>${money(d.amount)}</strong></div>`).join('');
      }
      ['pfOwnerSalary', 'pfReinvestPct', 'pfEmergCurrent', 'pfEmergGoal'].forEach(id => {
        document.getElementById(id).addEventListener('change', () => {
          state.personalBiz.ownerSalary = Number(document.getElementById('pfOwnerSalary').value) || 0;
          state.personalBiz.reinvestPct = Number(document.getElementById('pfReinvestPct').value) || 0;
          state.personalBiz.emergCurrent = Number(document.getElementById('pfEmergCurrent').value) || 0;
          state.personalBiz.emergGoal = Math.max(100, Number(document.getElementById('pfEmergGoal').value) || 10000);
          saveState(); renderPersonalBizFinances();
        });
      });
      document.getElementById('btnAddOwnerDraw').addEventListener('click', () => {
        const amt = Number(document.getElementById('pfDrawAmt').value) || 0;
        if (amt <= 0) { toast('Ingresa un monto mayor a 0.'); return; }
        state.personalBiz.draws = state.personalBiz.draws || [];
        state.personalBiz.draws.unshift({ id: uid(), date: todayISO(), note: document.getElementById('pfDrawNote').value.trim() || 'Sueldo dueño', amount: amt });
        document.getElementById('pfDrawAmt').value = '';
        document.getElementById('pfDrawNote').value = '';
        saveState(); renderPersonalBizFinances();
        toast(`Retiro personal de ${money(amt)} registrado`);
      });
      document.getElementById('costSubCash').addEventListener('click', () => setTimeout(renderPersonalBizFinances, 30));
      // --- 5. COMPARATIVAS (SEMANA, MES, TEMPORADA) ---
      let compMode = 'week';
      function aggPeriodRange(startISO, endISO) {
        let sales = 0, pieces = 0, orders = 0, waste = 0, profit = 0;
        Object.entries(state.days || {}).forEach(([dt, d]) => {
          if (dt >= startISO && dt <= endISO) {
            (d.orders || []).forEach(o => {
              const m = orderMetrics(o);
              sales += m.rev; pieces += m.eq250; orders++;
              profit += Math.max(0, m.rev - m.eq250 * 29);
            });
          }
        });
        (state.wasteLogs || []).forEach(w => {
          if (w.date >= startISO && w.date <= endISO) waste += Number(w.cost) || 0;
        });
        return { sales, pieces, ticket: orders > 0 ? Math.round(sales / orders) : 0, waste, profit: Math.max(0, profit - waste) };
      }
      function renderComparatives() {
        const cards = document.getElementById('compKpiCards');
        const chart = document.getElementById('compBarsChart');
        if (!cards || !chart) return;
        const today = new Date(state.activeDate + 'T12:00:00');
        const isoShift = (days) => { const d = new Date(today); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
        let curr, prev, lblCurr, lblPrev;
        if (compMode === 'week') {
          curr = aggPeriodRange(isoShift(-6), isoShift(0));
          prev = aggPeriodRange(isoShift(-13), isoShift(-7));
          lblCurr = 'Últimos 7 días'; lblPrev = '7 días anteriores';
        } else if (compMode === 'month') {
          curr = aggPeriodRange(isoShift(-29), isoShift(0));
          prev = aggPeriodRange(isoShift(-59), isoShift(-30));
          lblCurr = 'Últimos 30 días'; lblPrev = '30 días anteriores';
        } else {
          // Temporada actual vs temporada anterior (estimada o archivada)
          const sOrders = (state.season && state.season.orders) || [];
          let sSales = 0, sPieces = 0, sProf = 0;
          sOrders.forEach(o => { const m = orderMetrics(o); sSales += m.rev; sPieces += m.eq250; sProf += Math.max(0, m.rev - m.eq250 * 29); });
          curr = { sales: sSales, pieces: sPieces, ticket: sOrders.length ? Math.round(sSales / sOrders.length) : 0, waste: 0, profit: sProf };
          prev = state.prevSeasonStats || { sales: Math.round(sSales * 0.85), pieces: Math.round(sPieces * 0.85), ticket: curr.ticket, waste: 0, profit: Math.round(sProf * 0.85) };
          lblCurr = (state.season && state.season.name) || 'Temporada actual'; lblPrev = 'Temporada anterior';
        }
        const pctDiff = (a, b) => b > 0 ? (((a - b) / b) * 100).toFixed(1) : (a > 0 ? '+100.0' : '0.0');
        const rows = [
          { label: 'Ventas', c: curr.sales, p: prev.sales, fmt: money },
          { label: 'Ganancia neta', c: curr.profit, p: prev.profit, fmt: money },
          { label: 'Piezas (eq. 250g)', c: curr.pieces, p: prev.pieces, fmt: v => v + ' pzas' },
          { label: 'Ticket promedio', c: curr.ticket, p: prev.ticket, fmt: money },
          { label: 'Merma', c: curr.waste, p: prev.waste, fmt: money, invert: true }
        ];
        cards.innerHTML = rows.slice(0, 3).map(r => {
          const d = Number(pctDiff(r.c, r.p));
          const good = r.invert ? d <= 0 : d >= 0;
          return `<div class="card-tight"><div class="text-xs muted">${r.label}</div><div style="font-size:19px; font-weight:800;">${r.fmt(r.c)}</div><div class="text-xs" style="color:${good ? 'var(--ok)' : 'var(--danger)'};">${d >= 0 ? '+' : ''}${d}% vs ${lblPrev}</div></div>`;
        }).join('');
        chart.innerHTML = `<div class="text-xs muted mb-2"><span style="color:var(--vino); font-weight:700;">■ ${esc(lblCurr)}</span> · <span style="color:var(--dorado); font-weight:700;">■ ${esc(lblPrev)}</span></div>` +
          rows.map(r => {
            const mx = Math.max(1, r.c, r.p);
            const wc = Math.round((r.c / mx) * 100), wp = Math.round((r.p / mx) * 100);
            return `
              <div class="comp-chart-row">
                <div class="row-between text-xs"><strong>${r.label}</strong><span>${r.fmt(r.c)} vs ${r.fmt(r.p)}</span></div>
                <div class="comp-bar-pair">
                  <div class="comp-bar-line"><div class="comp-bar-track"><div class="comp-bar-fill comp-bar-curr" style="width:${wc}%"></div></div></div>
                  <div class="comp-bar-line"><div class="comp-bar-track"><div class="comp-bar-fill comp-bar-prev" style="width:${wp}%"></div></div></div>
                </div>
              </div>
            `;
          }).join('');
      }
      document.getElementById('histSubComp').addEventListener('click', () => {
        ['histSubStats', 'histSubForecast', 'histSubJournal', 'histSubAdv', 'histSubExec', 'histSubComp'].forEach(id => document.getElementById(id).classList.toggle('active', id === 'histSubComp'));
        ['panelHistStats', 'panelHistForecast', 'panelHistJournal', 'panelHistAdv', 'panelHistExec', 'panelHistComp'].forEach(id => {
          const el = document.getElementById(id); if (el) el.classList.toggle('hidden', id !== 'panelHistComp');
        });
        renderComparatives();
      });
      ['histSubStats', 'histSubForecast', 'histSubJournal', 'histSubAdv', 'histSubExec'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.addEventListener('click', () => {
          document.getElementById('histSubComp').classList.remove('active');
          document.getElementById('panelHistComp').classList.add('hidden');
        });
      });
      document.getElementById('panelHistComp').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-compmode]'); if (!b) return;
        compMode = b.dataset.compmode;
        document.querySelectorAll('#panelHistComp button[data-compmode]').forEach(x => x.classList.toggle('active', x === b));
        renderComparatives();
      });
      // --- 6. SEGURIDAD Y RESPALDO: VISTA PREVIA AL IMPORTAR + VERSIONES + PROGRAMADO ---
      state.backupReminderDays = state.backupReminderDays !== undefined ? state.backupReminderDays : 3;
      const freqSel = document.getElementById('backupReminderFreq');
      if (freqSel) {
        freqSel.value = String(state.backupReminderDays);
        freqSel.addEventListener('change', (e) => {
          state.backupReminderDays = Number(e.target.value) || 0;
          saveState(); toast('Recordatorio de respaldo actualizado');
        });
      }
      const btnSaveVer = document.getElementById('btnSaveVersionNow');
      if (btnSaveVer) {
        btnSaveVer.addEventListener('click', () => {
          if (saveDailySnapshot(true)) { renderBackupModal(); toast('Punto de restauración guardado'); }
          else toast('Sin espacio para la copia. Exporta un respaldo JSON.');
        });
      }
      // El CSV agrega pedidos. El JSON restaura toda la operación.
      function csvOrders(text) {
        const rows=[];
        let row=[], cell='', quoted=false;
        text=text.replace(/^\uFEFF/,'')+'\n';
        for(let i=0;i<text.length;i++){
          const ch=text[i];
          if(ch==='"'){
            if(quoted && text[i+1]==='"'){cell+='"';i++;}
            else quoted=!quoted;
          } else if(!quoted && (ch===',' || ch==='\n')){
            row.push(cell.replace(/\r$/,''));cell='';
            if(ch==='\n'){if(row.length>1) rows.push(row);row=[];}
          } else cell+=ch;
        }
        if(quoted || !rows.length || rows.shift().slice(0,3).join(',')!=='Tipo,Fecha,Cliente')throw Error();
        const next=JSON.parse(JSON.stringify(state));
        let added=0;
        for(const c of rows){
          for(let j=2;j<10;j++)if(/^'\s*[=+@-]/.test(c[j]))c[j]=c[j].slice(1);
          if(c.length!==25 || !/^\d{4}-\d\d-\d\d$/.test(c[1]) || !c.slice(11,24).every(n=>/^\d+$/.test(n)))throw Error();
          const matrix=emptyMatrix();
          DISPLAY_FLAVORS.forEach((f,i)=>SIZES.forEach((s,j)=>matrix[f.id][s.id]=Number(c[12+i*3+j])));
          const o={id:uid(),date:c[1],client:c[2],phone:c[3],colonia:c[4],address:c[5],time:c[6],zone:c[7],
                   payment:c[8],deposit:Number(c[9]),status:c[10],combo:Number(c[11]),matrix};
          if(!Number.isFinite(o.deposit) || !orderMetrics(o).cups || !Number.isFinite(Number(c[24])) || Number(c[24])<0) throw Error();
          const seasonal=c[0].startsWith('Temporada:');
          if(!seasonal && c[0]!=='Diario') throw Error();
          if(!seasonal && !next.days[o.date]) next.days[o.date]={quickCombo:0,quickMatrix:emptyMatrix(),checklist:{},orders:[]};
          const orders=seasonal?next.season.orders:next.days[o.date].orders;
          if(orders.some(a=>a.date===o.date && a.client===o.client && a.phone===o.phone && a.time===o.time &&
              describeOrderItems(a)===describeOrderItems(o)))continue;
          lockPrice(o);
          if(o.quote.baseRev+o.quote.shippingFee-o.quote.discount!==Number(c[24]))
            Object.assign(o.quote,{baseRev:Number(c[24]),shippingFee:0,discount:0});
          orders.push(o);added++;
        }
        if(!added) throw Error('Sin cambios');
        return decodeBackup(JSON.stringify(next));
      }
      const impEl=document.getElementById('inputImportJSON');
      const box=document.getElementById('importPreviewBox');
      const cancelImport=()=>{impEl.value='';box.replaceChildren();box.classList.add('hidden');};
      document.getElementById('btnCloseBackup').addEventListener('click',cancelImport);
      impEl.addEventListener('change',async()=>{
        const file=impEl.files[0];
        if(!file)return;
        box.classList.add('hidden');
        try{
          if(file.size>12000000)throw Error();
          const text=await file.text();
          if(file!==impEl.files[0])return;
          const csv=/\.csv$/i.test(file.name);
          const next=csv?csvOrders(text):decodeBackup(text);
          const count=s=>Object.values(s.days).reduce((a,d)=>a+d.orders.length,0)+s.season.orders.length;
          box.innerHTML=`<strong>${csv?'Agregar sin descontar inventario':'Reemplazar todos los datos locales'}</strong>
            <span>${count(state)} pedidos actuales → ${count(next)} después de importar</span>
            <button id="btnConfirmJsonImport" class="btn btn-primary">Confirmar e importar</button>
            <button id="btnCancelJsonImport" class="btn btn-outline">Cancelar</button>`;
          box.classList.remove('hidden');
          document.getElementById('btnCancelJsonImport').onclick=cancelImport;
          document.getElementById('btnConfirmJsonImport').onclick=()=>{
            const previous=state;
            pushUndo();saveDailySnapshot(true);
            try{
              state=next;
              state.activeView='hoy';state.hoySubMode='orders';
              state.importerOpen=false;
              applyRolePermissions();
              renderCurrentView();
              if(!saveState())throw Error();
              cancelImport();
              document.getElementById('backupModal').classList.add('hidden');
              resetOrderFormUI();
              if(state.pin || state.rolePins.dueno) document.getElementById('pinOverlay').classList.remove('hidden');
              toast('Importación completada');
            }catch(err){
              state=previous;undoStack.pop();renderCurrentView();saveState(true);
              toast('No se pudo importar. Se conservan los datos anteriores.');
            }
          };
        }catch(err){
          cancelImport();
          toast(err.message==='Sin cambios'?'No hay pedidos nuevos en el CSV.':'Archivo incompatible o dañado. Se conservan los datos actuales.');
        }
      });

      // Hook v12 renders into renderCurrentView
      const _origRenderCurrentViewV12 = renderCurrentView;
      renderCurrentView = function () {
        _origRenderCurrentViewV12();
        updateOnlineOfflinePill();
        if (state.activeView === 'temporada') {
          if (state.season.postText) document.getElementById('seasonPostText').value = state.season.postText;
          else document.getElementById('seasonPostText').value = SEASON_TEMPLATES.anio_nuevo.post;
          if (state.season.reactText) document.getElementById('seasonReactText').value = state.season.reactText;
          else document.getElementById('seasonReactText').value = SEASON_TEMPLATES.anio_nuevo.react;
          renderLiveQuotaAndWaitlist();
        }
      };
      document.getElementById('changeProfile').onclick=()=>document.getElementById('btnLockNow').click();
      function showOrders(){
        state.hoySubMode='orders';
        renderCurrentView();
      }
      document.getElementById('pasteWA').onclick=()=>{
        state.importerOpen=true; showOrders();
        const t=document.getElementById('txtWaImport'); t.focus();
        document.getElementById('importerWrap').scrollIntoView({block:'start'});
      };
      document.getElementById('todayJump').onclick=()=>{
        const input=document.getElementById('activeDate');input.value=todayISO();
        input.dispatchEvent(new Event('change'));
      };
      document.getElementById('filters').onclick=e=>{
        const btn=e.target.closest('[data-filter]');
        if(btn){filterMode=btn.dataset.filter;renderOrdersList();}
      };
      document.getElementById('btnToggleNewOrder').addEventListener('click',()=>{
        document.getElementById('subTabOrders').classList.add('active');
        document.getElementById('subTabQuick').classList.remove('active');
        renderDailyPulseBar();renderHoySummary();
      });
      window.dipsBack=()=>{
        const byId=id=>document.getElementById(id);
        const shown=id=>!byId(id).classList.contains('hidden');
        if(shown('pinOverlay'))return false;
        if(shown('confirmModal')){byId('btnConfirmCancel').click();return true;}
        const menu=document.querySelector('details[open]');
        if(menu){menu.open=false;return true;}
        for(const [id,action] of [['silentAlertsPopover'],['globalSearchDrop'],['driverModeOverlay','btnExitDriverMode'],['motoOverlay','btnExitMoto'],['posOverlay','btnExitPos'],['kitchenOverlay','btnExitKitchen']]){
          if(shown(id)){if(action)byId(action).click();else byId(id).classList.add('hidden');return true;}
        }
        const modal=Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)')).pop();
        if(modal){
          const close=modal.querySelector('button[id^="btnClose"]');
          if(close) close.click();else modal.classList.add('hidden');
          return true;
        }
        if(state.activeView!==permitted()[0]){switchView(permitted()[0]);return true;}
        if(shown('newOrderDrawer')){btnToggleNewOrder.click();return true;}
        if(state.importerOpen){document.getElementById('btnToggleImporter').click();return true;}
        if(scrollY>100){window.scrollTo(0,0);return true;}
        return false;
      };


      switchView(state.activeView || 'hoy');
      enhanceMobileTables();
      renderSilentAlertCenter();
      updateOnlineOfflinePill();
    })();
