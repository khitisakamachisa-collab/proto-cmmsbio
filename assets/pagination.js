(function () {
  "use strict";

  function create(containerId, onChange) {
    var container = document.getElementById(containerId);
    if (!container) throw new Error("No se encontró el contenedor de paginación: " + containerId);
    var page = 0;
    var size = 10;
    var total = 0;
    var sizes = [10, 20, 50];

    function pageCount() {
      return Math.max(1, Math.ceil(total / size));
    }

    function render(rowCount) {
      total = rowCount;
      page = Math.min(page, pageCount() - 1);
      var pages = pageCount();
      var start = total ? page * size + 1 : 0;
      var end = Math.min((page + 1) * size, total);
      container.innerHTML =
        '<label class="pagination-size">Filas por página <select class="select" data-pager-size aria-label="Filas por página">' +
          sizes.map(function (value) {
            return '<option value="' + value + '"' + (size === value ? " selected" : "") + ">" + value + "</option>";
          }).join("") +
        '</select></label><span class="pagination-range">' + start + "-" + end + " de " + total +
        '</span><div class="pagination-controls">' +
          '<button class="icon-btn" type="button" data-page="0" aria-label="Inicio" title="Inicio"' + (page === 0 ? " disabled" : "") + '><span class="material-symbols-rounded" aria-hidden="true">first_page</span></button>' +
          '<button class="icon-btn" type="button" data-page="' + Math.max(0, page - 1) + '" aria-label="Anterior" title="Anterior"' + (page === 0 ? " disabled" : "") + '><span class="material-symbols-rounded" aria-hidden="true">chevron_left</span></button>' +
          '<span class="pagination-page">' + (page + 1) + " / " + pages + "</span>" +
          '<button class="icon-btn" type="button" data-page="' + Math.min(pages - 1, page + 1) + '" aria-label="Siguiente" title="Siguiente"' + (page >= pages - 1 ? " disabled" : "") + '><span class="material-symbols-rounded" aria-hidden="true">chevron_right</span></button>' +
          '<button class="icon-btn" type="button" data-page="' + (pages - 1) + '" aria-label="Final" title="Final"' + (page >= pages - 1 ? " disabled" : "") + '><span class="material-symbols-rounded" aria-hidden="true">last_page</span></button>' +
        "</div>";
    }

    container.addEventListener("click", function (event) {
      var button = event.target.closest("[data-page]");
      if (!button || button.disabled) return;
      page = Number(button.getAttribute("data-page"));
      onChange();
    });
    container.addEventListener("change", function (event) {
      var select = event.target.closest("[data-pager-size]");
      if (!select) return;
      size = Number(select.value);
      page = 0;
      onChange();
    });

    return {
      slice: function (rows) {
        total = rows.length;
        page = Math.min(page, pageCount() - 1);
        render(total);
        return rows.slice(page * size, (page + 1) * size);
      },
      reset: function () { page = 0; },
      render: render
    };
  }

  window.CMMS_Pagination = { create: create };
})();
