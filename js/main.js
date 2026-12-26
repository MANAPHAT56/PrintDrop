// จุดเริ่มต้น: โครงหน้า → หน้าจอ → router
App.renderLayout();
['initDashboards','initFeed','initProduct','initComments','initShare','initShops','initLeaderboard','initProfile','initCheckout','initOrders','initStudio'].forEach(f=>App[f]());
$$('[data-slot=cups]').forEach(el=>el.outerHTML=App.ui.cups());
addEventListener('hashchange',App.route);
App.route();
