/////////////////////////////////////////////////////////////////////////////////////
//                                                                                 //
//  Libhelper - .Net ActiveX Object loader by Arthur Liberman © 2010 - 2026        //
//                                                                                 //
//  Copyright © 2010 - 2026 Arthur Liberman. GPL-3.0-or-later; see License.txt.    //
//                                                                                 //
//  https://www.alcpu.com/CoreTemp                                                 //
//                                                                                 //
//  Email: arthur_liberman@hotmail.com                                             //   
//                                                                                 //
//  interface ICoreTempInterface                                                   //
//  {                                                                              //
//        void Refresh();                                                          //
//        int GetLoad(int Index);                                                  //
//        int GetTjMax(int Index);                                                 //
//        int CoreCount { get; }                                                   //
//        int CPUCount { get; }                                                    //
//        float GetTemp(int Index);                                                //
//        float VID { get; }                                                       //
//        float CPUSpeed { get; }                                                  //
//        float FSBSpeed { get; }                                                  //
//        float Multiplier { get; }                                                //
//        string CPUName { get; }                                                  //
//        bool Fahrenheit { get; }                                                 //
//        bool DeltaToTjMax { get; }                                               //
//        int RAMTotal { get; }                                                    //
//        int RAMUsed { get; }                                                     //
//        int RAMLoad { get; }                                                     //
//        bool IsSupportNewInfo { get; }                                           //
//        bool IsTdpSupported { get; }                                             //
//        bool IsPowerSupported { get; }                                           //
//        int GetTdp(int Index);                                                   //
//        float GetPower(int Index);                                               //
//        float GetMultipliers(int Index);                                         //
//  }                                                                              //
//                                                                                 //
/////////////////////////////////////////////////////////////////////////////////////

var CoreTemp;
var CoreTempActive = false;
var ElementsBuilt = false;
var historyArrays = new Array();
var maxValueArray = new Array();
var stockColors = new Array();
var barSections = new Array(), graphs = new Array();
var cpuVendor = "";

var colors = ["#FFD800", "#B6FF00", "#4CFF00", "#00FF21", "#00FF90", "#00FFFF", "#00B2FF", "#0065FF",
              "#6B3AFF", "#B200FF", "#FF00DC", "#FF006E", "#FF0000", "#7F0000", "#7F3300", "#FF6A00",
              "#FFFFFF"];

function onLoad() {
    // initDebug();
    debugLog("onLoad path=" + System.Gadget.path, true);
    debugLog("onLoad version=" + System.Gadget.version);
}

function openTaskMan() {
    var oShell = new ActiveXObject("WScript.Shell");
    oShell.Run("%WINDIR%\\System32\\taskmgr.exe", 1, false);
    oShell = null;
}

function createCoreInfoElements() {
    var coreCount, coresPerCpu, ramIndex, pwrIndex;
    var node;
    while (barSections.length > 1) {
        node = barSections.pop();
        if (node != null || node != undefined) {
            node.parentNode.removeChild(node);
        }
    }
    while (graphs.length > 1) {
        node = graphs.pop();
        if (node != null || node != undefined) {
            node.parentNode.removeChild(node);
        }
    }
    stockColors = new Array();
    barSections = new Array();
    graphs = new Array();
    try {
        CoreTemp.Refresh();
        coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
        coresPerCpu = coreCount / CoreTemp.CPUCount;
        pwrIndex = coreCount;
        ramIndex = pwrIndex + 1;
    }
    catch (err) {
        cpuName.innerHTML = err.message;
        debugLog(err.message);
        barSections.push(Core0);
        var core = document.getElementById("Core0").cloneNode(true);
        core.id = "Core1";
        barSections.push(core);
        graphs.push(Core0Graph);
        return;
    }

    var colorOffset;
    switch (coreCount) {
        case 2:
            colorOffset = 4;
            break;
        case 3:
            colorOffset = 3;
            break;
        case 4:
            colorOffset = 2;
            break;
        default:
            colorOffset = Math.max(1, parseInt((colors.length / coreCount), 10));
            break;
    }

    var element = document.getElementById("Core0");
    var i, newCore, newElement;
    for (i = 0; i < coreCount + 2; i++) {
        if (i == 0) {
            newCore = element;
        }
        else {
            newCore = element.cloneNode(true);
            Cores.insertBefore(newCore, Cores.lastChild);
        }
        barSections.push(newCore);
        newCore.id = "Core" + i;
        newCore.style.pixelTop = element.style.pixelTop + (12 * i);
        newCore.childNodes[0].cells[0].childNodes[0].innerHTML = "c" + i;
        stockColors.push((i * colorOffset) % colors.length);
        newCore.style.color = colors[stockColors[i]];
        newCore.childNodes[4].style.backgroundColor = colors[stockColors[i]];
    }

    stockColors[pwrIndex] = 5;                  // Power
    stockColors[ramIndex] = colors.length - 1;  // White
    stockColors.push(colors.length - 1);        // Global load graph color
    stockColors.push(colors.length - 1);        // Highest temp graph color
    barSections[pwrIndex].style.color = colors[stockColors[pwrIndex]];
    barSections[pwrIndex].childNodes[0].cells[0].childNodes[0].innerHTML = "";
    barSections[pwrIndex].childNodes[4].style.backgroundColor = colors[stockColors[pwrIndex]];
    barSections[ramIndex].style.color = "white";
    barSections[ramIndex].childNodes[0].cells[0].childNodes[0].innerHTML = "";
    barSections[ramIndex].childNodes[4].style.backgroundColor = "white";

    Graphs.style.pixelTop = newCore.style.pixelTop + 18;
    element = document.getElementById("Core0Graph");
    debugLog("", true);
    for (i = 0; i < coreCount + 4; i++) {
        if (i == 0) {
            newCore = element;
        }
        else {
            //            newCore = element.cloneNode(true);
            newCore = document.createElement("v:shape");
            newCore.style.position = element.style.position;
            newCore.style.left = element.style.left;
            newCore.style.top = element.style.top;
            newCore.style.width = element.style.width;
            newCore.style.height = element.style.height;
            Graphs.insertBefore(newCore, Graphs.lastChild);
        }
        graphs.push(newCore);
        historyArrays.push(new Array());
        newCore.id = "Core" + i + "Graph";

        // Copy the custom fields over.
        newCore.strokecolor = colors[stockColors[i]];
        newCore.filled = element.filled;
        newCore.strokeweight = element.strokeweight;
        newCore.fillcolor = element.fillcolor;
        newCore.coordorigin = element.coordorigin;
        newCore.path = element.path;
        newCore.coordsize = element.coordsize;
    }

    for (i = coreCount; i < coreCount + 4; i++) {
        graphs[i].coordsize.y = 100;
        graphs[i].strokecolor = "white";
        graphs[i].style.visibility = "hidden";
    }
    graphs[ramIndex].style.visibility = "visible";
    graphs[pwrIndex].style.visibility = "visible";
    ElementsBuilt = true;
}

function changeCoreColor(core) {
    if (event.propertyName == "style.color") {
        core.childNodes[0].childNodes[0].childNodes[0].childNodes[0].childNodes[0].style.color = core.style.color;
        core.childNodes[0].childNodes[0].childNodes[0].childNodes[1].childNodes[0].style.color = core.style.color;
        core.childNodes[0].childNodes[0].childNodes[0].childNodes[2].childNodes[0].style.color = core.style.color;
        core.childNodes[0].childNodes[0].childNodes[0].childNodes[3].childNodes[0].style.color = core.style.color;
    }
}

var lastErr = null;
function refreshDisplay(dataValid) {

    if (dataValid) {
        try {
            coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
        }
        catch (err) {
            coreCount = 0;
            cpuName.innerHTML = err.message;
            if (err && lastErr != err.message) {
                debugLog(err.message);
            }
            lastErr = err.message;
        }
    }
    else {
        coreCount = 0;
    }

    if (coreCount == 0 && CoreTempActive) {
        CoreTempActive = false;
        buildGUI(false);
    }
    else if (coreCount > 0 && !CoreTempActive) {
        CoreTempActive = true;
        buildGUI(true);
    }

    if (!CoreTempActive) {
        cpuName.innerHTML = showCpuLogo ? "Core Temp is off." : "Core Temp is not running.";
        CoreTempActive = false;
        return;
    }

    // Core temperature and load.
    var i;
    var temp, load, clock, offset = 0;
    var tempLabel, loadLabel, bar;
    var ratio = (zoomPercent / 100.0) * 0.6;
    // CPU speed, VID and RAM information
    try {
        cpuName.innerHTML = CoreTemp.CPUName;
        if (showCpuLogo) {
            switch (cpuVendor) {
                case "Intel":
                    cpuName.innerHTML = cpuName.innerHTML.replace("Intel ", "");
                    break;
                case "AMD":
                    cpuName.innerHTML = cpuName.innerHTML.replace("AMD ", "");
                    break;
                case "VIA":
                    cpuName.innerHTML = cpuName.innerHTML.replace("VIA ", "");
                    break;
            }
        }
        if (ghzClock) {
            clock = (CoreTemp.CPUSpeed / 1000.0).toFixed(1) + "GHz ";
        }
        else {
            clock = CoreTemp.CPUSpeed.toFixed(0) + "MHz ";
        }
        cpuClock.innerHTML = "Clock: " + clock + "(" + CoreTemp.FSBSpeed.toFixed(0) + " x " + CoreTemp.Multiplier.toFixed(1) + ")";
        cpuInfo.innerHTML = CoreTemp.VID ? "VID: " + CoreTemp.VID.toFixed(4) + "V - TjMax: " : "VID: N/A - TjMax: ";
        cpuInfo.innerHTML += CoreTemp.GetTjMax(0) ? CoreTemp.GetTjMax(0) + (CoreTemp.Fahrenheit ? "&ordm;F" : "&ordm;C") : "N/A";
        tdpInfo.innerHTML = "&nbsp;&nbsp;TDP: " + CoreTemp.GetTdp(0) + " Watts";
    }
    catch (err) {
        cpuInfo.innerHTML = err.message;
        debugLog(err.message);
    }

    for (i = 0; i < coreCount + 2; i++) {
        try {
            tempLabel = barSections[i].childNodes[0].cells[2].childNodes[0];
            loadLabel = barSections[i].childNodes[1];
            bar = barSections[i].childNodes[4];

            offset = 0;
            if (i < coreCount) {
                temp = parseInt(CoreTemp.GetTemp(i), 10);
                load = CoreTemp.GetLoad(i);
                if (showTemps) {
                    offset = autoTemps == 1 ? minTemp : 0;
                    historyArrays[i].unshift(temp);
                }
                else {
                    historyArrays[i].unshift(load);
                }

                tempLabel.innerHTML = (temp == 0) ? "N/A" : temp + (CoreTemp.Fahrenheit ? "&ordm;F" : "&ordm;C");
                loadLabel.innerHTML = load + "%";
                bar.style.pixelWidth = parseInt(load * ratio, 10);
            }
            else if (i == coreCount) {
                tempLabel.innerHTML = "PWR";
                load = Math.min(CoreTemp.GetPower(0), CoreTemp.GetTdp(0));
                loadLabel.innerHTML = CoreTemp.GetPower(0).toFixed(0) + "W";
                var pwrRatio = ratio / (CoreTemp.GetTdp(0) / 100);
                historyArrays[i].unshift(load.toFixed(0));
                bar.style.pixelWidth = parseInt(load * pwrRatio, 10);
            }
            else if (i == coreCount + 1) {
                tempLabel.innerHTML = "RAM";
                ramInfo.innerHTML = "RAM Used: " + CoreTemp.RAMUsed + " / " + CoreTemp.RAMTotal + "MB";
                load = CoreTemp.RAMLoad;
                loadLabel.innerHTML = load + "%";
                historyArrays[i].unshift(load);
                bar.style.pixelWidth = parseInt(load * ratio, 10);
            }
            //var anim = new animation(bar, parseInt(load), 300);
            //anim.start();
            drawGraph(i, offset);
        }
        catch (err) {
            cpuName.innerHTML = err.message;
            debugLog(err.message);
        }
    }
    load = 0;
    for (var j = 0; j < coreCount; j++) {
        load += CoreTemp.GetLoad(j);
    }
    load = parseInt(Math.max(0, Math.min(100, (load / coreCount))), 10);
    historyArrays[coreCount + 2].unshift(load);
    drawGraph(coreCount + 2, 0);

    temp = -255;
    var newTemp;
    for (var j = 0; j < coreCount; j++) {
        newTemp = parseInt(CoreTemp.GetTemp(j), 10);
        if (temp < newTemp) {
            temp = newTemp;
        }
    }
    historyArrays[coreCount + 3].unshift(temp);
    drawGraph(coreCount + 3, autoTemps == 1 ? minTemp : 0);
}

function makeRange(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

var FACETED_FILL_LAYER_IDS =
    ["bgFacetFill", "bgFacetTop", "bgFacetLeft", "bgFacetRight"];

var FACETED_BACKGROUND_THEMES = {
    "Navy Blue": {
        strokeColor: "#6a8cad",
        baseFillColor: "#355a7d",
        gradientColorTop: "#001016",
        gradientColorBottom: "#0c2537",
        topFacetColor: "#ffffff",
        topFacetOpacity: "0.10",
        sideFacetColor: "#ffffff",
        sideFacetOpacity: "0.10"
    },
    "Carbon": {
        strokeColor: "#666666",
        baseFillColor: "#151515",
        gradientColorTop: "#2f2f2f",
        gradientColorBottom: "#0b0b0b",
        topFacetColor: "#9a9a9a",
        topFacetOpacity: "0.12",
        sideFacetColor: "#808080",
        sideFacetOpacity: "0.12"
    }
};

function isProgrammaticBackground(name) {
    var paint = document.getElementById("bgPaintVml");
    var fill = document.getElementById("bgPaintVmlFill");
    return !paint || !fill || FACETED_BACKGROUND_THEMES[name] != undefined || name == "Black";
}

function setFacetedFillLayersVisible(visible) {
    var i, el;
    for (i = 0; i < FACETED_FILL_LAYER_IDS.length; i++) {
        el = document.getElementById(FACETED_FILL_LAYER_IDS[i]);
        if (el) {
            el.style.visibility = visible ? "visible" : "hidden";
        }
    }
}

function applyFacetedTheme(theme) {
    var paint = document.getElementById("bgPaintVml");
    var fill = document.getElementById("bgPaintVmlFill");
    var bgFill = document.getElementById("bgFacetFill");
    var bgGradient = document.getElementById("bgFacetFillGradient");
    var topFacet = document.getElementById("bgFacetTop");
    var topFacetFill = document.getElementById("bgFacetTopFill");
    var leftFacet = document.getElementById("bgFacetLeft");
    var leftFacetFill = document.getElementById("bgFacetLeftFill");
    var rightFacet = document.getElementById("bgFacetRight");
    var rightFacetFill = document.getElementById("bgFacetRightFill");

    setFacetedFillLayersVisible(true);
    paint.setAttribute("filled", "f");
    paint.strokecolor = theme.strokeColor;

    if (bgFill) {
        bgFill.fillcolor = theme.baseFillColor;
    }
    if (bgGradient) {
        bgGradient.type = "gradient";
        bgGradient.color = theme.gradientColorTop;
        bgGradient.color2 = theme.gradientColorBottom;
        bgGradient.angle = 90;
    }
    if (topFacet) {
        topFacet.fillcolor = theme.topFacetColor;
    }
    if (topFacetFill) {
        topFacetFill.opacity = theme.topFacetOpacity;
    }
    if (leftFacet) {
        leftFacet.fillcolor = theme.sideFacetColor;
    }
    if (leftFacetFill) {
        leftFacetFill.opacity = theme.sideFacetOpacity;
    }
    if (rightFacet) {
        rightFacet.fillcolor = theme.sideFacetColor;
    }
    if (rightFacetFill) {
        rightFacetFill.opacity = theme.sideFacetOpacity;
    }
}

function applyGadgetBackground() {
    var paint = document.getElementById("bgPaintVml");
    var fill = document.getElementById("bgPaintVmlFill");
    if (!paint || !fill) {
        background.style.visibility = "visible";
        background.src = "images/backgrounds/" + bgName + ".png";
        return;
    }
    if (isProgrammaticBackground(bgName)) {
        background.style.visibility = "hidden";
        paint.style.visibility = "visible";
        var ratio = (zoomPercent / 100.0);
        paint.strokeweight = (2 * ratio) + "px";
        if (FACETED_BACKGROUND_THEMES[bgName] != undefined) {
            applyFacetedTheme(FACETED_BACKGROUND_THEMES[bgName]);
        }
        else {
            setFacetedFillLayersVisible(false);
            paint.setAttribute("filled", "t");
            paint.strokecolor = "#444444";
            fill.type = "solid";
            fill.color = "#000000";
        }
    } else {
        setFacetedFillLayersVisible(false);
        background.style.visibility = "visible";
        background.src = "images/backgrounds/" + bgName + ".png";
        paint.style.visibility = "hidden";
    }
}

function resizeGadgetChrome(width, height, left, top, zoomRatio) {
    resize(background, width, height, left, top, null, null, zoomRatio);
    var paint = document.getElementById("bgPaintVml");
    if (paint) {
        resize(paint, width - 1 / zoomRatio, height - 1 / zoomRatio, left, top, null, null, zoomRatio);
    }
    var i, el;
    for (i = 0; i < FACETED_FILL_LAYER_IDS.length; i++) {
        el = document.getElementById(FACETED_FILL_LAYER_IDS[i]);
        if (el) {
            resize(el, width, height, left, top, null, null, zoomRatio);
        }
    }
}

function setGadgetChromePixelHeight(pixelHeight, zoomRatio) {
    if (background) {
        background.style.pixelHeight = pixelHeight;
    }
    var h = pixelHeight - 2 * zoomRatio;
    var i, el;
    for (i = 0; i < FACETED_FILL_LAYER_IDS.length; i++) {
        el = document.getElementById(FACETED_FILL_LAYER_IDS[i]);
        if (el) {
            el.style.pixelHeight = h;
        }
    }
    var paint = document.getElementById("bgPaintVml");
    if (paint) {
        paint.style.pixelHeight = h;
    }
}

function drawGraph(index, offset) {
    var graph = graphs[index];
    if (graph) {
        var array = historyArrays[index];
        var maxValue = graph.coordsize.y;
        var maxCount = graph.coordsize.x;  
        if (array.length > 1800) {
            array.splice(maxCount, array.length - maxCount);
        }
        var range = Math.min(maxCount, array.length);
        var path = "m " + maxCount + "," + makeRange(maxValue + offset - array[0], 0, maxValue) + " l ";
        for (var i = 1; i <= range; i++) {
            path += (maxCount - i) + "," + makeRange(maxValue + offset - array[i - 1], 0, maxValue) + ", ";
        }
        graph.path = path;
    }
}

function buildGUI(Show) {
    var coreCount, coresPerCpu;
    var showTempsOld = showTemps;
    var i;
    try {
        loadSettings();
        coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
        coresPerCpu = coreCount / CoreTemp.CPUCount;
    }
    catch (err) {
        cpuName.innerHTML = err.message;
        debugLog(err.message);
        coreCount = coresPerCpu = 0;
    }

    applyGadgetBackground();
    createCoreInfoElements();
    if (!ElementsBuilt) {
    }

    setCpuLogo();
    showTdp = showTdp && CoreTemp.IsTdpSupported;
    if (showTemps != showTempsOld) {
        for (i = 0; i < coreCount; i++) {
            historyArrays[i] = new Array();
        }
    }

    gadgetTitle.style.color = titleColor;
    cpuName.style.color = cpuNameColor;
    cpuClock.style.color = clockColor;
    cpuInfo.style.color = vidColor;
    ramInfo.style.color = ramColor;
    tdpInfo.style.color = tdpColor;

    var gadgetHeight = 151;
    var visibility = Show ? "visible" : "hidden";
    getCoreTemp.style.visibility = Show ? "hidden" : "visible";
    Cores.style.visibility = visibility;
    Graphs.style.visibility = visibility;
    gadgetHeight = Show ? gadgetHeight + 12 * coreCount : 74;
    try {
        var tjMax;
        if (coreCount > 0) {
            for (i = 0; i < coreCount + 4; i++) {
                var core = (i < coreCount + 2) ? barSections[i] : null;
                var coreGraph = graphs[i];
                coreGraph.style.visibility = "hidden";
                coreGraph.strokeweight = lineWidth + "px";
                if (core) {
                    core.style.visibility = "hidden";
                }
                switch (setting) {
                    case 0:
                        if (core) {
                            core.style.color = colors[stockColors[i]];
                            core.childNodes[4].style.backgroundColor = colors[stockColors[i]];
                        }
                        coreGraph.strokecolor = colors[stockColors[i]];
                        break;
                    case 1:
                        if (core) {
                            core.style.color = coreColors[i];
                            core.childNodes[4].style.backgroundColor = coreColors[i];
                        }
                        coreGraph.strokecolor = coreColors[i];
                        break;
                    case 2:
                        if (core) {
                            core.style.color = singleColor;
                            core.childNodes[4].style.backgroundColor = singleColor;
                        }
                        coreGraph.strokecolor = singleColor;
                        break;
                }
                if (i >= coreCount + 1 && i <= coreCount + 2) {
                    continue;
                }
                if (i == coreCount && CoreTemp.IsTdpSupported) {
                    coreGraph.coordsize.y = CoreTemp.GetTdp(0);
                }
                else if (showTemps || i == coreCount + 3) {
                    if (autoTemps == 0) {
                        var index = (i == coreCount + 3) ? 0 : (i / coresPerCpu);
                        try {
                            tjMax = CoreTemp.GetTjMax(index);
                        }
                        catch (err) {
                            tjMax = 100;
                            cpuName.innerHTML = err.message;
                            debugLog(err.message);
                        }
                    }
                    else if (autoTemps == 1) {
                        tjMax = maxTemp - minTemp;
                    }
                    tjMax = (tjMax > 0) ? tjMax : 100;
                    coreGraph.coordsize.y = tjMax;
                }
                else {
                    coreGraph.coordsize.y = 100;
                }
            }
            for (i = 0; i < displayBars.length && i < coreCount + 2; i++) {
//                if (i == coreCount && CoreTemp.IsPowerSupported) {
                    barSections[displayBars[i]].style.visibility = "visible";
//                }
//                else if (i != coreCount) {
//                    barSections[displayBars[i]].style.visibility = "visible";
//                }
            }
            if (!showGraph) {
                for (i = 0; i < displayGraphs.length && i < coreCount + 4; i++) {
                    graphs[displayGraphs[i]].style.visibility = "";
                }
                Graphs.style.visibility = "hidden";
            }
            else {
                for (i = 0; i < displayGraphs.length; i++) {
//                    if (i == coreCount && CoreTemp.IsPowerSupported) {
//                        graphs[displayGraphs[i]].style.visibility = "visible";
//                    }
//                    else if (i != coreCount) {
                        graphs[displayGraphs[i]].style.visibility = "visible";
//                    }
                }
            }
        }

        zoom(zoomPercent);
        cpuName.style.visibility = showCpuName ? "visible" : "hidden";
        cpuClock.style.visibility = showClocks ? "visible" : "hidden";
        cpuInfo.style.visibility = showVid ? "visible" : "hidden";
        ramInfo.style.visibility = showRam ? "visible" : "hidden";
        tdpInfo.style.visibility = showTdp ? "visible" : "hidden";
        if (!Show) {
            var ratio = (zoomPercent / 100.0);
            setGadgetChromePixelHeight(gadgetHeight * ratio, ratio);
            document.body.style.pixelHeight = gadgetHeight * ratio;
            resize(cpuName, 152, 16, 4, 23, 12, null, ratio);
            cpuName.style.visibility = "visible";
            cpuName.innerHTML = showCpuLogo ? "Core Temp is off." : "Core Temp is not running.";
            cpuClock.innerHTML = "";
            cpuInfo.innerHTML = "";
            ramInfo.innerHTML = "";
        }

        if (Updater.isUpdateAvailable()) {
            gadgetVersion.innerHTML = "Version <b>" + Updater.getUpdateVersion() + "</b> is available!";
            gadgetVersion.style.visibility = "visible";
        }
        else if (Updater.isNewsAvailable()) {
            gadgetVersion.innerHTML = Updater.getNewsXml().getNotification();
            gadgetVersion.style.visibility = "visible";
        }
        else {
            gadgetVersion.style.visibility = "hidden";
        }
    }
    catch (err) {
        cpuName.innerHTML = err.message;
        debugLog(err.message);
    }
}

function setCpuLogo() {
    if (showCpuLogo) {
        cpuLogo.style.visibility = "visible";
        var size = 32, logoFile = "cpu";
        if (zoomPercent < 125) {
            size = 32;
        }
        else if (zoomPercent < 175) {
            if (showCpuName) {
                size = 48;
            }
            else {
                size = 32;
            }
        }
        else if (zoomPercent < 300) {
            if (showCpuName) {
                size = 64;
            }
            else {
                size = 32;
            }
        }
        else {
            if (showCpuName) {
                size = 128;
            }
            else {
                size = 64;
            }
        }
        if (!showDefaultLogo) {
            try {
                cpuVendor = CoreTemp.CPUName;
                if (cpuVendor.indexOf("Intel") >= 0) {
                    cpuVendor = "Intel";
                }
                else if (cpuVendor.indexOf("AMD") >= 0) {
                    cpuVendor = "AMD";
                }
                else if (cpuVendor.indexOf("VIA") >= 0) {
                    cpuVendor = "VIA";
                }
            }
            catch (err) {
                cpuVendor = "";
            }
            switch (cpuVendor) {
                case "Intel":
                    logoFile = "intel";
                    break;
                case "AMD":
                    logoFile = "amd";
                    break;
                case "VIA":
                    logoFile = "via";
                    break;
                default:
                    logoFile = "cpu";
                    break;
            }
        }

//        cpuLogo.src = "images/logos/" + logoFile + ".svg";
        cpuLogo.src = "images/logos/" + logoFile + size + ".png";
    }
    else {
        cpuLogo.style.visibility = "hidden";
    }
}

function zoom(percent) {
    var core, coreCount;
    var ratio = (percent / 100.0);
    var backgroundBleed = 0;
    try {
        coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
    }
    catch (err) {
        coreCount = 0;
        cpuName.innerHTML = err.message;
        debugLog(err.message);
    }
    if (!isProgrammaticBackground(bgName)) {
        for (var i = 0; i < coreCount + 2; i++) {
            if (barSections[i].style.visibility == "visible") {
                backgroundBleed++;
            }
        }
        backgroundBleed = backgroundBleed * 0.75;
    }
    resize(getCoreTemp, 144, null, 8, 40, 13, null, ratio);
    var top = 7 + backgroundBleed;
    resize(gadgetTitle, 152, null, 4, top, 14, null, ratio);
    top += 14;
    if (showCpuLogo) {
        var logoSize = showCpuName ? 32 : 16;
        cpuName.style.paddingLeft = (logoSize + 5) * ratio;
        gadgetTitle.style.paddingLeft = logoSize * ratio;
        resize(cpuLogo, logoSize, logoSize, 8, top - 13, null, null, ratio);
    }
    else {
        cpuName.style.paddingLeft = 0;
        gadgetTitle.style.paddingLeft = 0;
    }
    if (showCpuName) {
        top += 3;
        resize(cpuName, 152, 15, 4, top, 12, null, ratio);
        top += 12;
    }
    if (showClocks) {
        top += 3;
        resize(cpuClock, 152, 14, 4, top, 11, null, ratio);
        top += 11;
    }
    if (showVid) {
        top += 3;
        resize(cpuInfo, 152, null, 4, top, 11, null, ratio);
        top += 11;
    }
    if (showRam) {
        top += 3;
        resize(ramInfo, 152, null, 4, top, 11, null, ratio);
        top += 11;
    }
    if (showTdp) {
        top += 3;
        resize(tdpInfo, 152, null, 4, top, 11, null, ratio);
        top += 11;
    }

    top += 3;
    for (var i = 0; i < coreCount + 2; i++) {
        core = barSections[i];
        if (core != undefined && core.style.visibility == "visible") {
            resize(core, 152, null, 0, top, 11, null, ratio);
            resize(core.childNodes[0], null, null, 70, 0, 11, null, ratio);
            resize(core.childNodes[1], 152, null, 0, 0, null, null, ratio);
            resize(core.childNodes[2], 60, 8, 8, 4, null, null, ratio);
            resize(core.childNodes[4], 25, 8, 8, 4, null, null, ratio);
            core.childNodes[4].tag = 25;
            resize(core.childNodes[4].childNodes[0], 60, 8, null, null, null, null, ratio);
            top += 12;
        }
    }
    if (coreCount > 0) {
        var maxCoreWidth = 0;
        var cell;
        for (var i = 0; i < coreCount + 2; i++) {
            cell = barSections[i].childNodes[0].cells[0];
            /* Clear previously forced width so shrink-zoom can recompute natural text width. */
            cell.width = "";
            cell.style.width = "";
            if (maxCoreWidth < cell.scrollWidth) {
                maxCoreWidth = cell.scrollWidth;
            }
        }
        for (var i = 0; i < coreCount + 2; i++) {
            barSections[i].childNodes[0].cells[0].width = maxCoreWidth;
        }
    }
    var coreGraphs = Graphs;
    var graph;
    top += 6;
    resize(coreGraphs, 160, 42, 0, top, null, null, ratio);
    for (var i = 0; i < coreGraphs.childNodes.length; i++) {
        graph = coreGraphs.childNodes[i];
        resize(graph, 142, 42, 8, 0, null, null, ratio);;
        graph.style.pixelWidth -= 2;
        graph.style.pixelHeight -= 2;
        graph.style.pixelTop++;
        graph.style.pixelLeft++;
    }
    resize(graphsFrame, 142, 42, 8, 0, null, null, ratio);
    if (coreGraphs.style.visibility == "visible") {
        top += 51;
    }
    top += 2;
    if (Updater.isUpdateAvailable() || Updater.isNewsAvailable()) {
        top -= 8;
        resize(gadgetVersion, 144, null, 8, top, 13, null, ratio);
        top += 45;
    }

    resizeGadgetChrome(160, top + backgroundBleed, null, null, ratio);
    resize(document.body, 160, top + backgroundBleed, null, null, null, null, ratio);
}

function resize(element, width, height, left, top, fontsize, coordsize, zoomRatio) {
    if (element) {
        if (width != null) {
            element.style.pixelWidth = width * zoomRatio;
        }
        if (height != null) {
            element.style.pixelHeight = height * zoomRatio;
        }
        if (left != null) {
            element.style.pixelLeft = left * zoomRatio;
        }
        if (top != null) {
            element.style.pixelTop = top * zoomRatio;
        }
        if (fontsize != null) {
            element.style.fontSize = fontsize * zoomRatio;
        }
        if (coordsize != null) {
            element.coordsize = coordsize * zoomRatio;
        }
    }
}

function enableUpdateNotifications() {
    if (updateTimerId == null) {
        updateTimerId = setTimeout("onTimerCheckUpdates(false)", 10000);
    }

    Updater.reset();
    buildGUI(CoreTempActive);
    refreshDisplay(true);
}

function onTimer() {
    var dataValid = false;
    try {
        CoreTemp.Refresh();
        dataValid = true;
    }
    catch (err) {
        if (err && lastErr != err.message) {
            debugLog(err.message);
        }
        lastErr = err.message;
    }

    refreshDisplay(dataValid);
}

document.onreadystatechange = function () {
    if (document.readyState == "complete") {
        CoreTemp = GetLibrary();
        if (CoreTemp == null) {
            buildGUI(false);
            cpuName.innerHTML = "Load library error!";
            getCoreTemp.style.visibility = "hidden";
            return;
        }

        System.Gadget.settingsUI = "settings.html";
        System.Gadget.Flyout.file = "flyout.html";
        System.Gadget.onSettingsClosed = settingsClosed;
        System.Gadget.onDock = dockStateChanged;
        System.Gadget.onUndock = dockStateChanged;
        System.Gadget.document.parentWindow.Updater = Updater;
        createCoreInfoElements();
        try {
            CoreTemp.Refresh();
            buildGUI(true);
        }
        catch (err) {
            buildGUI(false);
        }
        onTimer();
        setInterval("onTimer()", 1000);
        enableUpdateNotifications();
    }
}

var firstDockStateChange = true;
function dockStateChanged() {
    applyGadgetBackground();
    if (firstDockStateChange) {
        firstDockStateChange = false;
        return;
    }
    System.Gadget.beginTransition();

    if (System.Gadget.docked) {
        System.Gadget.Settings.write("showGraph", false);
    }
    else {
        System.Gadget.Settings.write("showGraph", true);
    }
    buildGUI(CoreTempActive);
    refreshDisplay(true);
    var timeTransition = 2;
    System.Gadget.endTransition(System.Gadget.TransitionType.morph, timeTransition);
}

// --------------------------------------------------------------------
// Handle the Settings dialog closed event.
// event = System.Gadget.Settings.ClosingEvent argument.
// --------------------------------------------------------------------
function settingsClosed(event) {
    // User hits OK on the settings page.
    if (event.closeAction == event.Action.commit) {
        buildGUI(CoreTempActive);
        refreshDisplay(true);
        enableUpdateNotifications();
    }
    // User hits Cancel on the settings page.
    else if (event.closeAction == event.Action.cancel) {
    }
}

var bgName;
var setting, showGraph, showTemps, coreColors, singleColor, zoomPercent;
var showCpuName, showClocks, showVid, showRam, showTdp, showCpuLogo, showDefaultLogo, showUpdates;
var titleColor, cpuNameColor, clockColor, vidColor, ramColor, tdpColor, autoTemps, maxTemp, minTemp, lineWidth, displayGraphs, displayBars, ghzClock;

function loadSettings() {
    var coreCount = CoreTemp.CoreCount * CoreTemp.CPUCount;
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

    showGraph = System.Gadget.Settings.read("showGraph");
    if (0 == showGraph.length) {
        showGraph = true;
    }

    showTemps = System.Gadget.Settings.read("showTemps");
    if (0 == showTemps.length) {
        showTemps = false;
    }

    showCpuLogo = System.Gadget.Settings.read("showCpuLogo");
    if (0 == showCpuLogo.length) {
        showCpuLogo = true;
    }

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
        if (i == (coreCount + 1)) {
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


function animation(bar, value, timeSpan) {
    this.bar = bar;
    this.ratio = (zoomPercent / 100.0) * 0.6;
    this.numOfSteps = Math.round((parseInt(value * this.ratio, 10) - bar.style.pixelWidth) / this.ratio);
    if (1 > this.ratio) {
        this.numOfSteps = Math.round(this.numOfSteps * this.ratio);
    }
    this.stepSize = Math.max(1, this.ratio);
    if (this.numOfSteps > 20) {
        this.stepSize /= (this.numOfSteps / 20);
        this.numOfSteps = 20;
    }
    if (this.numOfSteps < 0) {
        this.stepSize *= -1;
    }
    this.numOfSteps = Math.abs(this.numOfSteps);
    this.stepSize = Math.round(this.stepSize);
    this.active = 0;
    this.timer = null;
    this.targetValue = value;                       // pointer to path object
    this.pathIdx = 0;                               // step counter
    this.tickInt = Math.min(25, Math.round(timeSpan / this.numOfSteps));      // tick interval in msec
    this.onStart = null;                            // hook for external action
    this.onStop = null;
}

animation.prototype.start = function () {
    if (this.active || this.numOfSteps == 0)
        return;

    var savThis = this;  // make a local copy for closure

    this.pathIdx = 0;  // start at beginning of path
    this.active = 1;
    this.step();
    if (this.numOfSteps > 1) {
        // create closure
        this.timer = setInterval(function () { savThis.step() }, savThis.tickInt);
    }
    if (this.onStart)
        this.onStart();
}

animation.prototype.resume = function () {
    if (this.active)
        return;

    var savThis = this;

    // this.pathIdx resumes where it was stopped
    this.step();
    this.active = 1;
    // create closure
    this.timer = setInterval(function () { savThis.step() }, savThis.tickInt);
    if (this.onStart)
        this.onStart();
}

animation.prototype.stop = function ()    // same as pause, pathIdx not reset to 0
{
    if (!this.timer)
        return false;
    clearInterval(this.timer);
    this.active = 0;
    if (this.onStop)
        this.onStop();
}

animation.prototype.step = function () {
    this.pathIdx++;
    if (this.pathIdx < this.numOfSteps) {
        this.bar.style.pixelWidth += this.stepSize;
    }
    else {
        this.bar.style.pixelWidth = parseInt(this.targetValue * this.ratio, 10);
        this.stop();
    }
}
