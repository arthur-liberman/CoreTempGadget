/////////////////////////////////////////////////////////////////////////////////////
//                                                                                 //
//  Core Temp Gadget by Arthur Liberman © 2010 - 2026                              //
//                                                                                 //
//  Copyright © 2010 - 2026 Arthur Liberman. GPL-3.0-or-later; see License.txt.    //
//                                                                                 //
//  https://www.alcpu.com/CoreTemp                                                 //
//                                                                                 //
//  Email: arthur_liberman@hotmail.com                                             //
//                                                                                 //
/////////////////////////////////////////////////////////////////////////////////////

var bgName;
var setting, showGraph, showTemps, coreColors, singleColor, zoomPercent;
var showCpuName, showClocks, showVid, showRam, showTdp, showCpuLogo, showDefaultLogo, showUpdates, showNews;
var titleColor, cpuNameColor, clockColor, vidColor, ramColor, tdpColor, autoTemps, maxTemp, minTemp, lineWidth, displayGraphs, displayBars, ghzClock;
var selectedCore;
var isLoading = true;
var CoreTemp;
var Updater;
var coreTempRunning = false;

var colors = ["#FFD800", "#B6FF00", "#4CFF00", "#00FF21", "#00FF90", "#00FFFF", "#00B2FF", "#0065FF",
              "#6B3AFF", "#B200FF", "#FF00DC", "#FF006E", "#FF0000", "#7F0000", "#7F3300", "#FF6A00", "#FFFFFF"];

function toggleDiv(div) {
    div.style.display = div.style.display == 'block' ? 'none' : 'block';
}

function adjustItemPositons () {
    var customColors = document.getElementsByTagName("input");
    var rows = labelTable.getElementsByTagName("tr");
    var size, rowSize;
    if (414 < document.body.scrollHeight) {
        multiColorPreview.style.paddingLeft = 0;
        singleColorPreview.style.paddingLeft = 89;
        size = 55;
        rowSize = 89;
    }
    else {
        multiColorPreview.style.paddingLeft = 22;
        singleColorPreview.style.paddingLeft = 101;
        size = 60;
        rowSize = 101;
    }
    for (var i = 0; i < customColors.length; i++) {
        if (customColors[i].className == "color") {
            customColors[i].style.pixelWidth = size;
        }
    }
    for (var i = 0; i < rows.length; i++) {
        rows[i].childNodes[0].style.pixelWidth = rowSize;
    }
}

function onNotification(element) {
    if (event.propertyName == "style.display") {
        setTimeout("adjustItemPositons();", 10);
    }
}

function checkUpdates() {
    if (Updater.checkForUpdate(true)) {
        updateInfo.innerHTML = "Version <b>" + Updater.getUpdateVersion() + "</b> is available. Click on 'Download' for more infromation.<br />";
        var a = document.createElement("a");
        a.className = "ct";
        a.href = Updater.getUpdateXml().getUrl();
        a.innerHTML = "<b>Download</b><br />";
        updateInfo.appendChild(a);
    }
    else {
        updateInfo.innerHTML = "<b>Congratulations!</b><br />Core Temp Gadget is up to date.";
    }
    updateInfo.style.display = "block";
}

function validateNumber(field) {
    var key = window.event ? event.keyCode : event.which;

    if (event.keyCode == 8 || event.keyCode == 46
     || event.keyCode == 37 || event.keyCode == 39) {
        window.event.returnValue = true;
        return true;
    }
    else if (key < 48 || key > 57) {
        window.event.returnValue = false;
        return false;
    }
    else
        window.event.returnValue = true;
    return true;
}

function showGraphChanged(state) {
    showGraph = state;
    if (showGraph) {
        graphOptions.disabled = "";
    }
    else {
        graphOptions.disabled = "disabled";
    }
}

function showTempsChanged(state) {
    switch (state) {
        case "loads":
            showTemps = false;
            graphTempsOptions.disabled = "disabled";
            maxTempValue.disabled = "disabled";
            minTempValue.disabled = "disabled";
            break;
        case "temps":
            showTemps = true;
            graphTempsOptions.disabled = "";
            if (autoTemps) {
                maxTempValue.disabled = "";
                minTempValue.disabled = "";
            }
            break;
    }
}

function tempsGraphsChanged(state) {
    try {
        var value = parseInt(state, 10);
        autoTemps = value;
        switch (value) {
            case 0:
                maxTempValue.disabled = "disabled";
                minTempValue.disabled = "disabled";
                rdoAutomatic.checked = "checked";
                break;
            case 1:
                maxTempValue.disabled = "";
                minTempValue.disabled = "";
                rdoManual.checked = "checked";
                break;
        }
    }
    catch (err) {
    }
}

function hideCpuLogoChanged(state) {
    showCpuLogo = state;
    if (showCpuLogo) {
        chkDefaultLogo.disabled = "";
    }
    else {
        chkDefaultLogo.disabled = "disabled";
    }
}

function showDefaultChanged(state) {
    showDefaultLogo = state;
}

function hideCpuNameChanged(state) {
    showCpuName = state;
}

function hideFrequencyChanged(state) {
    showClocks = state;
}

function hideVidChanged(state) {
    showVid = state;
}

function hideRamChanged(state) {
    showRam = state;
}

function hideTdpChanged(state) {
    showTdp = state;
}

function showUpdatesChanged(state) {
    showUpdates = state;
}

function showNewsChanged(state) {
    showNews = state;
}

function ghzClockChanged(state) {
    ghzClock = state;
}

function colorSettingChanged(index) {
    if (index != "1") {
        coreSelect.disabled = "disabled";
        multiColorSelect.disabled = "disabled";
        multiColorSelect.nextSibling;
        multiColorPicker.disabled = "disabled";
    }
    else {
        coreSelect.disabled = "";
        multiColorSelect.disabled = "";
        if (multiColorSelect.selectedIndex == multiColorSelect.length - 1) {
            multiColorPicker.disabled = "";
        }
        else {
            multiColorPicker.disabled = "disabled";
        }
    }
    if (index != "2") {
        singleColorSelect.disabled = "disabled";
        singleColorPicker.disabled = "disabled";
    }
    else {
        singleColorSelect.disabled = "";
        if (singleColorSelect.selectedIndex == singleColorSelect.length - 1) {
            singleColorPicker.disabled = "";
        }
        else {
            singleColorPicker.disabled = "disabled";
        }
    }
    setting = index;
}


function colorSelected(object) {
    switch (object.id) {
        case "titleColorSelect":
            titleColor = colorChange(object, titleColorPicker);
            break;
        case "cpuNameColorSelect":
            cpuNameColor = colorChange(object, cpuNameColorPicker);
            break;
        case "clockSpeedColorSelect":
            clockColor = colorChange(object, clockSpeedColorPicker);
            break;
        case "vidTjmaxColorSelect":
            vidColor = colorChange(object, vidTjmaxColorPicker);
            break;
        case "ramColorSelect":
            ramColor = colorChange(object, ramColorPicker);
            break;
        case "tdpColorSelect":
            tdpColor = colorChange(object, tdpColorPicker);
            break;
        default:
            if (setting == 1) {
                coreColors[selectedCore] = colorChange(object, multiColorPicker);
            }
            else if (setting == 2) {
                singleColor = colorChange(object, singleColorPicker);
            }
            break;
    }
}

function colorChange(object, picker) {
    object.blur();
    if (object.selectedIndex == object.length - 1) {
        picker.disabled = "";
        if (!isLoading) {
            picker.color.showPicker();
        }
        return "#" + picker.color;
    }
    else {
        picker.color.fromString(object.value);
        picker.color.hidePicker();
        picker.disabled = "disabled";
        return object.value;
    }
}

function customColorSelected(object) {
    switch (object.id) {
        case "titleColorPicker":
            titleColor = "#" + object.color;
            break;
        case "cpuNameColorPicker":
            cpuNameColor = "#" + object.color;
            break;
        case "clockSpeedColorPicker":
            clockColor = "#" + object.color;
            break;
        case "vidTjmaxColorPicker":
            vidColor = "#" + object.color;
            break;
        case "ramColorPicker":
            ramColor = "#" + object.color;
            break;
        case "tdpColorPicker":
            tdpColor = "#" + object.color;
            break;
        default:
            if (setting == 1) {
                coreColors[selectedCore] = "#" + object.color;
            }
            else if (setting == 2) {
                singleColor = "#" + object.color;
            }
            break;
    }
}

function coreSelected(index) {
    selectedCore = index;
    if (setting == 1) {
        colorToSelect(coreColors[selectedCore], multiColorSelect, multiColorPicker);
    }
    else if (setting == 2) {
        colorToSelect(singleColor, singleColorSelect, singleColorPicker);
    }
}

function colorToSelect(color, select, picker) {
    var colorFound = false;
    for (var i = 0; i < select.options.length; i++) {
        if (select.options[i].value == color.toUpperCase()) {
            select.selectedIndex = i;
            colorFound = true;
            break;
        }
    }
    if (!colorFound) {
        select.selectedIndex = select.length - 1;
        try {
            picker.color.fromString(color);
        }
        catch (err) {
            debugLog("Error applying to color picker: " + err.name + " - Number: " + err.number + "; Description: " + err.description + "; Message: " + err.message);
            debugLog(err.message);
        }
    }
    colorChange(select, picker);
}

function loadSettings() {
    var coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
    System.Gadget.Settings.write("checkUpdate", false);

    var element = document.getElementById("coreSelect");
    var i;
    for (i = 0; i < coreCount; i++) {
        element.options.add(new Option("Core " + i, i, 0, 0));
    }
    i = coreCount;
    element.options.add(new Option("Power", i++, 0, 0));
    element.options.add(new Option("RAM", i++, 0, 0));
    element.options.add(new Option("CPU load", i++, 0, 0));
    element.options.add(new Option("High temp.", i++, 0, 0));
    element.selectedIndex = 0;
    selectedCore = 0;

    fillBackgrounds();
    setting = System.Gadget.Settings.read("setting");
    if (setting == "") {
        setting = 0;
    }

    ghzClock = System.Gadget.Settings.read("ghzClock");
    if (0 == ghzClock.length) {
        ghzClock = false;
    }

    autoTemps = System.Gadget.Settings.read("autoTemps");
    if (0 == autoTemps.length) {
        autoTemps = 0;
    }
    tempsGraphsChanged(autoTemps);

    showGraph = System.Gadget.Settings.read("showGraph");
    if (0 == showGraph.length) {
        showGraph = true;
    }
    showGraphChanged(showGraph);

    showTemps = System.Gadget.Settings.read("showTemps");
    if (0 == showTemps.length) {
        showTemps = false;
    }

    showCpuLogo = System.Gadget.Settings.read("showCpuLogo");
    if (0 == showCpuLogo.length) {
        showCpuLogo = true;
    }
    hideCpuLogoChanged(showCpuLogo);

    showDefaultLogo = System.Gadget.Settings.read("showDefaultLogo");
    if (0 == showDefaultLogo.length) {
        showDefaultLogo = false;
    }

    showCpuName = System.Gadget.Settings.read("showCpuName");
    if (0 == showCpuName.length) {
        showCpuName = true;
    }

    showClocks = System.Gadget.Settings.read("showClocks");
    if (0 == showClocks.length) {
        showClocks = true;
    }

    showRam = System.Gadget.Settings.read("showRam");
    if (0 == showRam.length) {
        showRam = true;
    }

    showTdp = System.Gadget.Settings.read("showTdp");
    if (0 == showTdp.length) {
        showTdp = true;
    }

    showVid = System.Gadget.Settings.read("showVid");
    if (0 == showVid.length) {
        showVid = true;
    }

    showUpdates = System.Gadget.Settings.read("showUpdates");
    if (0 == showUpdates.length) {
        showUpdates = true;
    }

    showNews = System.Gadget.Settings.read("showNews");
    if (0 == showNews.length) {
        showNews = true;
    }

    var colorsStr = System.Gadget.Settings.readString("colors");
    if (colorsStr == "") {
        coreColors = new Array();
    }
    else {
        coreColors = colorsStr.split(',');
    }
    for (var i = coreColors.length; i < coreCount; i++) {
        coreColors.push(colors[i % colors.length]);
    }
    for (var i = coreColors.length; i < coreCount + 4; i++) {
        if (i == (coreCount)) {
            coreColors.push(colors[5]); // Add Turquoise #2 for 'Power'
        }
        else {
            coreColors.push(colors[16]); // Add white
        }
    }

    singleColor = System.Gadget.Settings.read("singleColor");
    if (0 == singleColor.length) {
        singleColor = colors[0];
    }

    titleColor = System.Gadget.Settings.read("titleColor");
    if (0 == titleColor.length) {
        titleColor = "#FFFFFF";
    }

    cpuNameColor = System.Gadget.Settings.read("cpuNameColor");
    if (0 == cpuNameColor.length) {
        cpuNameColor = "#7CCDFF";
    }

    clockColor = System.Gadget.Settings.read("clockColor");
    if (0 == clockColor.length) {
        clockColor = "#7CCDFF";
    }

    vidColor = System.Gadget.Settings.read("vidColor");
    if (0 == vidColor.length) {
        vidColor = "#7CCDFF";
    }

    ramColor = System.Gadget.Settings.read("ramColor");
    if (0 == ramColor.length) {
        ramColor = "#7CCDFF";
    }

    tdpColor = System.Gadget.Settings.read("tdpColor");
    if (0 == tdpColor.length) {
        tdpColor = "#7CCDFF";
    }

    zoomPercent = System.Gadget.Settings.read("zoomPercent");
    if (0 == zoomPercent.length) {
        zoomPercent = 100;
    }

    lineWidth = System.Gadget.Settings.read("lineWidth");
    if (0 == lineWidth.length) {
        lineWidth = 1;
    }

    maxTemp = System.Gadget.Settings.read("maxTemp");
    if (0 == maxTemp.length) {
        if (CoreTemp.Fahrenheit) {
            maxTemp = 212;
        }
        else {
            maxTemp = 100;
        }
    }

    minTemp = System.Gadget.Settings.read("minTemp");
    if (0 == minTemp.length) {
        if (CoreTemp.Fahrenheit) {
            minTemp = 32;
        }
        else {
            minTemp = 0;
        }
    }

    displayGraphs = System.Gadget.Settings.readString("displayGraphs");
    if (displayGraphs == "") {
        displayGraphs = new Array();
        for (var i = 0; i < coreCount + 2; i++) {
            displayGraphs.push(i);
        }
    }
    else {
        displayGraphs = displayGraphs.split(',');
    }

    displayBars = System.Gadget.Settings.readString("displayBars");
    if (displayBars == "") {
        displayBars = new Array();
        for (var i = 0; i < coreCount + 2; i++) {
            displayBars.push(i);
        }
    }
    else if (displayBars == "-1") {
        displayBars = new Array();
    }
    else {
        displayBars = displayBars.split(',');
    }

    bgName = System.Gadget.Settings.readString("bgName");
    if (bgName == "") {
        bgName = "Navy Blue";
    }
}

function applySettings() {
    var coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
    if (showGraph) {
        chkGraph.checked = "checked";
    }
    if (showTemps) {
        showTempsChanged("temps");
        rdoTemperatures.checked = "checked";
    }
    else {
        showTempsChanged("loads");
        rdoLoads.checked = "checked";
    }
    if (ghzClock) {
        chkGhzClock.checked = "checked";
    }
    if (showCpuLogo) {
        chkHideLogo.checked = "checked";
    }
    if (showDefaultLogo) {
        chkDefaultLogo.checked = "checked";
    }
    if (showCpuName) {
        chkHideCpuName.checked = "checked";
    }
    if (showClocks) {
        chkHideFrequency.checked = "checked";
    }
    if (showVid) {
        chkHideVid.checked = "checked";
    }
    if (showRam) {
        chkHideRam.checked = "checked";
    }
    if (showTdp) {
        chkHideTdp.checked = "checked";
    }
    if (showUpdates) {
        chkHideUpdates.checked = "checked";
    }
    if (showNews) {
        chkHideNews.checked = "checked";
    } 
    document.getElementsByName("Colors")[setting].checked = "checked";
    colorToSelect(titleColor, titleColorSelect, titleColorPicker);
    colorToSelect(cpuNameColor, cpuNameColorSelect, cpuNameColorPicker);
    colorToSelect(clockColor, clockSpeedColorSelect, clockSpeedColorPicker);
    colorToSelect(vidColor, vidTjmaxColorSelect, vidTjmaxColorPicker);
    colorToSelect(ramColor, ramColorSelect, ramColorPicker);
    colorToSelect(tdpColor, tdpColorSelect, tdpColorPicker);
    colorToSelect(singleColor, singleColorSelect, singleColorPicker);
    colorToSelect(coreColors[0], multiColorSelect, multiColorPicker);
    colorSettingChanged(setting);
    zoom.value = zoomPercent;
    maxTempValue.value = maxTemp;
    minTempValue.value = minTemp;
    lineWidthValue.value = lineWidth;
    
    var row , cell, element;
    for (var i = 0; i < coreCount; i++) {
        createDisplayGraphTable(tableGraphDisplay, i);
        createDisplayGraphTable(tableBarDisplay, i);
    }
    createDisplayGraphTable(tableBarDisplay, coreCount, "Power", true);
    createDisplayGraphTable(tableBarDisplay, coreCount + 1, "RAM");
    i = coreCount;
    createDisplayGraphTable(tableGraphDisplay, i++, "Power", true);
    createDisplayGraphTable(tableGraphDisplay, i++, "RAM");
    createDisplayGraphTable(tableGraphDisplay, i++, "Global CPU load");
    createDisplayGraphTable(tableGraphDisplay, i++, "Highest temperature");

    var graph, bar;
    for (var i = 0; i < displayGraphs.length; i++) {
        graph = document.getElementById("displayGraph" + displayGraphs[i]);
        if (graph) {
            graph.checked = "checked";
        }
    }
    for (var i = 0; i < displayBars.length; i++) {
        bar = document.getElementById("displayBar" + displayBars[i]);
        if (bar) {
            bar.checked = "checked";
        }
    }
    for (var i = 0; i < bgSelect.options.length; i++) {
        if (bgSelect.options[i].value == bgName) {
            bgSelect.selectedIndex = i;
            break;
        }
    }
}

function createDisplayGraphTable(table, index, labelText, even) {
    if (even == undefined) {
        even = (index % 2) == 0;
    }
    if (labelText == undefined) {
        labelText = "Core #" + index;
    }

    var row, cell, element;
    if (even) {
        row = document.createElement("tr");
        table.childNodes[0].appendChild(row);
    }
    else {
        row = table.childNodes[0].lastChild;
    }
    cell = document.createElement("td");
    element = document.createElement("input");
    element.type = "checkbox";
    element.value = index;
    element.id = table.itemName + index;
    cell.appendChild(element);
    element = document.createElement("label");
    element.innerHTML = labelText;
    element.htmlFor = table.itemName + index;
    cell.appendChild(element);
    row.appendChild(cell);
}

document.onreadystatechange = function () {
    if (document.readyState == "complete") {
        jscolor.init();
        version.innerHTML = System.Gadget.version;
        System.Gadget.onSettingsClosing = settingsClosing;
        Updater = System.Gadget.document.parentWindow.Updater;
        CoreTemp = GetLibrary();
        if (CoreTemp == null) {
            document.getElementById("mainDiv").innerHTML =
            "Failed to load Core Temp interface library.<br />" +
            "Settings window could not be initiated.";
        }
        try {
            CoreTemp.Refresh();
            loadSettings();
            applySettings();
            //                        addFacebook();
            coreTempRunning = true;
            setTimeout("adjustItemPositons();", 10);
        }
        catch (err) {
            document.getElementById("mainDiv").innerHTML =
            "Core Temp is not running.<br />Core Temp is required for the gadget's operation. " +
            "You can download it by closing this window and clicking on the \"Get Core Temp\" link." +
            "<br /><br />Internal error message:<br /><b>" + err.description + "</b>";
            debugLog(err.description);
        }
        isLoading = false;
    }
}

// --------------------------------------------------------------------
// Handle the Settings dialog closed event.
// event = System.Gadget.Settings.ClosingEvent argument.
// --------------------------------------------------------------------
function settingsClosing(event) {
    // Save the settings if the user clicked OK.
    if (event.closeAction == event.Action.commit && coreTempRunning) {
        // Allow the Settings dialog to close.
        event.cancel = false;
        var string = "";
        var coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
        for (var i = 0; i < coreCount + 4; i++) {
            if (document.getElementById("displayGraph" + i).checked == true) {
                string += i + ",";
            }
        }
        string = string.substr(0, string.length - 1);
        if (string == "") {
            event.cancel = true;
            errorBox.innerHTML = "Please select one or more graphs to be displayed.";
            errorBox.style.display = "block";
            return;
        }
        System.Gadget.Settings.write("displayGraphs", string);

        string = "";
        for (var i = 0; i < coreCount + 2; i++) {
            if (document.getElementById("displayBar" + i).checked == true) {
                string += i + ",";
            }
        }
        string = string.substr(0, string.length - 1);
        if (string == "") {
            string = "-1";
        }
        System.Gadget.Settings.write("displayBars", string);

        string = "";
        for (var i = 0; i < coreColors.length; i++) {
            string += coreColors[i] + ",";
        }
        string = string.substr(0, string.length - 1);
        System.Gadget.Settings.write("colors", string);

        System.Gadget.Settings.write("setting", setting);
        System.Gadget.Settings.write("autoTemps", autoTemps);
        System.Gadget.Settings.write("ghzClock", ghzClock);
        System.Gadget.Settings.write("showGraph", showGraph);
        System.Gadget.Settings.write("showTemps", showTemps);
        System.Gadget.Settings.write("showCpuLogo", showCpuLogo);
        System.Gadget.Settings.write("showDefaultLogo", showDefaultLogo);
        System.Gadget.Settings.write("showCpuName", showCpuName);
        System.Gadget.Settings.write("showClocks", showClocks);
        System.Gadget.Settings.write("showVid", showVid);
        System.Gadget.Settings.write("showRam", showRam);
        System.Gadget.Settings.write("showTdp", showTdp);
        System.Gadget.Settings.write("singleColor", singleColor);
        System.Gadget.Settings.write("titleColor", titleColor);
        System.Gadget.Settings.write("cpuNameColor", cpuNameColor);
        System.Gadget.Settings.write("clockColor", clockColor);
        System.Gadget.Settings.write("vidColor", vidColor);
        System.Gadget.Settings.write("ramColor", ramColor);
        System.Gadget.Settings.write("tdpColor", tdpColor); 
        System.Gadget.Settings.write("showUpdates", showUpdates);
        System.Gadget.Settings.write("showNews", showNews);
        System.Gadget.Settings.write("zoomPercent", getIntFromField(zoom, 100));
        System.Gadget.Settings.write("maxTemp", getIntFromField(maxTempValue));
        System.Gadget.Settings.write("minTemp", getIntFromField(minTempValue));
        System.Gadget.Settings.write("lineWidth", getIntFromField(lineWidthValue));
        System.Gadget.Settings.write("bgName", bgSelect.options[bgSelect.selectedIndex].value);
    }
}

function getIntFromField(field, defValue) {
    var regExpr = new RegExp("^\\d\\.?\\d*$");
    if (!regExpr.test(field.value)) {
        if (defValue) {
            return defValue;
        }
        else {
            return 0;
        }
    }
    else {
        return parseInt(field.value, 10);
    }
}

function addFacebook() {
    var oRequest = new XMLHttpRequest();
    var sURL = "https://www.facebook.com/";
    oRequest.onreadystatechange = function () {
        if (oRequest.readyState == 4) {
            if (oRequest.status == 200) {
                var iframe = document.createElement('iframe');
                iframe.setAttribute("src", "https://www.facebook.com/plugins/like.php?href=https%3A%2F%2Fwww.facebook.com%2Fpages%2FCoreTemp%2F98414141360&amp;layout=standard&amp;show_faces=false&amp;width=260&amp;action=like&amp;colorscheme=light&amp;height=40");
                iframe.scrolling = "no";
                iframe.frameBorder = "0";
                iframe.style.border = "none";
                iframe.style.overflow = "hidden";
                iframe.style.pixelWidth = 265;
                iframe.style.pixelHeight = 40;
                iframe.allowTransparency = "true";
                facebookOffline.innerHTML = iframe.outerHTML;
            }
        }
    }

    oRequest.open("HEAD", sURL, true);
    oRequest.setRequestHeader("User-Agent", navigator.userAgent);
    oRequest.setRequestHeader("Cache-Control", "no-cache");
    oRequest.send(null);
}

function fillBackgrounds() {
    var builtIn = ["Navy Blue", "Carbon", "Black"];
    var seen = {};
    var i;
    for (i = 0; i < builtIn.length; i++) {
        seen[builtIn[i].toLowerCase()] = true;
        bgSelect.options.add(new Option(builtIn[i], builtIn[i], 0, 0));
    }

    var backgrounds = searchFiles(System.Gadget.path + "/images/backgrounds", "*.png", false);
    for (i = 0; i < backgrounds.length; i++) {
        var name = backgrounds[i].substring(0, backgrounds[i].lastIndexOf("."));
        var lower = name.toLowerCase();
        if (seen[lower]) {
            continue;
        }
        bgSelect.options.add(new Option(name, name, 0, 0));
    }
}

function searchFiles(path, filter, doRecursive) {
    var fileList = new Array();
    var searchText = new String(filter).toLowerCase();

    if (searchText.substring(0, 2) == "*.") {
        searchText = searchText.substring(1, searchText.length);
    }

    var files = new Enumerator(fSObj.GetFolder(path).Files);
    for (; !files.atEnd(); files.moveNext()) {
        var fileName = new String(files.item().name);
        if (fileName.toLowerCase().search(searchText) > -1) {
            fileList.push(fileName);
        }
    }

    if (doRecursive) {
        var folders = new Enumerator(fSObj.GetFolder(path).SubFolders);
        for (; !folders.atEnd(); folders.moveNext()) {
            var subPath = new String(folders.item().path);
            fileList = fileList.concat(searchFiles(subPath, filter, true));
        }
    }

    return fileList;
}