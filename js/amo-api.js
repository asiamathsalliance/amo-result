/** AMO certificate lookup API (local Node server vs Render). Override with window.AMO_API_BASE if needed. */
(function () {
    var host = window.location.hostname;
    var local = host === "localhost" || host === "127.0.0.1";
    window.AMO_API_BASE =
        window.AMO_API_BASE ||
        (local ? "http://127.0.0.1:3000" : "https://competition-backend-1-zd68.onrender.com");
})();