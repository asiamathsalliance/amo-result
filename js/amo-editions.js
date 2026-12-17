/**
 * Published AMO medal-list editions (static pages).
 * Add a year here and drop data + index.html under amo/{round}/{year}/.
 */
(function (global) {
    var preliminaryYears = [2026];
    var finalsYears = [2025, 2026];

    function listPath(round, year) {
        return "amo/" + round + "/" + year + "/";
    }

    global.AMO_EDITIONS = {
        preliminary: {
            years: preliminaryYears,
            listPath: function (year) {
                return listPath("preliminary", year);
            },
        },
        finals: {
            years: finalsYears,
            listPath: function (year) {
                return listPath("finals", year);
            },
        },
        listPath: listPath,
    };
})(window);