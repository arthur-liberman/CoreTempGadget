
// SPDX-License-Identifier: GPL-3.0-or-later

var currentVersion = System.Gadget.version;
var updateTimerId = null;
var xmlVer = null;

function compareVersions(left, right) {
    var leftParts = left.toString().split(".");
    var rightParts = right.toString().split(".");
    var count = Math.max(leftParts.length, rightParts.length);
    var leftValue, rightValue;
    for (var i = 0; i < count; i++) {
        leftValue = parseInt(leftParts[i] || "0", 10);
        rightValue = parseInt(rightParts[i] || "0", 10);
        leftValue = isNaN(leftValue) ? 0 : leftValue;
        rightValue = isNaN(rightValue) ? 0 : rightValue;
        if (leftValue > rightValue) {
            return 1;
        }
        if (leftValue < rightValue) {
            return -1;
        }
    }

    return 0;
}

var Updater = new function () {
    var xmlUpdateVersion = 0;
    var xmlNewsVersion = 0;
    var xmlNewsList;
    var updateXml = null;
    var newsXml = null;
    var isUpdateEnabled;
    var isNewsEnabled;
    var oRequest = new XMLHttpRequest();
    var UPDATE_URL = "https://updates.alcpu.com/gadget/gadgetver.xml";
    var NEWS_URL = "https://updates.alcpu.com/gadget/gadgetnews.xml";

    this.TypeEnum = {
        Update: "0",
        News: "1"
    }

    this.reset = function () {
        xmlUpdateVersion = 0;
        xmlNewsVersion = 0;
        this.checkIfEnabled();
    }

    this.getUpdateUrl = function () {
        return UPDATE_URL;
    }

    this.getNewsUrl = function () {
        return NEWS_URL;
    }

    this.getUpdateVersion = function () {
        return xmlUpdateVersion;
    }

    this.getNewsVersion = function () {
        return xmlNewsVersion;
    }

    this.isUpdateAvailable = function (force) {
        return (isUpdateEnabled || force == true) && compareVersions(xmlUpdateVersion, currentVersion) > 0;
    }

    this.isNewsAvailable = function (force) {
        return (isNewsEnabled || force == true) && !newsContains();
    }

    this.getUpdateXml = function () {
        return updateXml;
    }

    this.getNewsXml = function () {
        return newsXml;
    }

    this.checkForUpdate = function (force) {
        debugLog("checkForUpdate force=" + force);
        debugLog("checkForUpdate enabled=" + isUpdateEnabled);
        debugLog("checkForUpdate path=" + System.Gadget.path);
        debugLog("checkForUpdate currentVersion=" + currentVersion);

        if (!isUpdateEnabled && force != true) {
            debugLog("checkForUpdate skipped");
            return false;
        }

        var xml = getXmlFile(UPDATE_URL);
        debugLog("checkForUpdate xmlNull=" + (xml == null));
        if (xml != null) {
            updateXml = new UpdateXmlWrapper(xml);
            try {
                xmlUpdateVersion = updateXml.getVersion();
                debugLog("checkForUpdate xmlUpdateVersion=" + xmlUpdateVersion);
                var compareResult = compareVersions(xmlUpdateVersion, currentVersion);
                debugLog("checkForUpdate compare=" + compareResult);
                if (compareResult <= 0) {
                    xmlUpdateVersion = 0;
                }
            }
            catch (err) {
                xmlUpdateVersion = 0;
                debugLog(err.message);
            }
        }

        debugLog("checkForUpdate result=" + (xmlUpdateVersion != 0));
        return xmlUpdateVersion != 0;
    }

    this.checkForNews = function (force) {
        if (!isNewsEnabled && force != true) {
            return false;
        }

        var xml = getXmlFile(NEWS_URL);
        if (xml != null) {
            newsXml = new UpdateXmlWrapper(xml);
            var docType = newsXml.getXmlVersion();
            if (docType >= 1.2 && newsXml.getType() == this.TypeEnum.News) {
                xmlNewsVersion = parseInt(newsXml.getNotificationId(), 10);
                if (newsContains()) {
                    xmlNewsVersion = 0;
                }
            }
        }

        return xmlNewsVersion != 0;
    }

    this.saveNewsList = function () {
        if (!newsContains()) {
            xmlNewsList.push(xmlNewsVersion);
        }

        System.Gadget.Settings.write("xmlNewsList", xmlNewsList);
    }

    this.checkIfEnabled = function () {
        var temp = System.Gadget.Settings.read("showUpdates");
        isUpdateEnabled = (0 != temp.length) ? temp : true;

        temp = System.Gadget.Settings.read("showNews");
        isNewsEnabled = (0 != temp.length) ? temp : true;
    }

    var temp = System.Gadget.Settings.readString("xmlNewsList");
    if (0 == temp.length) {
        xmlNewsList = new Array();
        xmlNewsList.push("0");
    }
    else {
        xmlNewsList = temp.split(',');
    }

    this.checkIfEnabled();

    function newsContains() {
        for (var i = 0; i < xmlNewsList.length; i++) {
            if (xmlNewsList[i] == xmlNewsVersion) {
                return true;
            }
        }

        return false;
    }

    function getXmlFile(sURL) {
        var xml = null;
        var requestUrl = getNoCacheUrl(sURL);
        debugLog("getXmlFile url=" + requestUrl);
        oRequest.open("GET", requestUrl, false);
        oRequest.timeout = 5000;
        oRequest.ontimeout = function () { debugLog("Core Temp Gadget: Time out occurred while downloading " + sURL); }
        oRequest.setRequestHeader("User-Agent", navigator.userAgent);
        oRequest.setRequestHeader("Cache-Control", "no-cache");
        oRequest.setRequestHeader("Pragma", "no-cache");
        oRequest.setRequestHeader("If-Modified-Since", "Sat, 1 Jan 2000 00:00:00 GMT");
        oRequest.send(null);
        debugLog("getXmlFile readyState=" + oRequest.readyState + " status=" + oRequest.status);
        debugLog("getXmlFile responseXMLNull=" + (oRequest.responseXML == null));
        debugLog("getXmlFile responseTextPrefix=" + oRequest.responseText.substring(0, 120));
        if (oRequest.readyState == 4 && oRequest.status == 200) {
            xml = getGadgetNode(oRequest.responseXML);
            debugLog("getXmlFile responseXmlGadgetNull=" + (xml == null));
            if (xml == null) {
                xml = getGadgetNode(parseXmlText(oRequest.responseText));
                debugLog("getXmlFile responseTextGadgetNull=" + (xml == null));
            }
        }

        return xml;
    }

    function getNoCacheUrl(sURL) {
        return sURL + (sURL.indexOf("?") >= 0 ? "&" : "?") + "t=" + new Date().getTime();
    }

    function getGadgetNode(xml) {
        if (xml != null) {
            xml = xml.getElementsByTagName("gadget");
            if (xml.length > 0) {
                return xml[0];
            }
        }

        return null;
    }

    function parseXmlText(text) {
        var xml = null;

        try {
            if (text != null && text.length > 0 && text.charCodeAt(0) == 65279) {
                text = text.substring(1);
            }

            xml = new ActiveXObject("Microsoft.XMLDOM");
            xml.async = false;
            xml.loadXML(text);
            if (xml.parseError.errorCode != 0) {
                debugLog(xml.parseError.reason);
                xml = null;
            }
        }
        catch (err) {
            xml = null;
            debugLog(err.message);
        }

        return xml;
    }
}

function UpdateXmlWrapper(xml) {
    var xmlContent = xml;

    this.getXmlVersion = function () {
        var ver;
        try {
            ver = parseFloat(xmlContent.attributes.getNamedItem("ver").text);
        }
        catch (err) {
            ver = 0;
            debugLog(err.message);
        }

        return ver;
    }

    this.getName = function () {
        return xmlContent.getElementsByTagName("name")[0].text;
    }

    this.getVersion = function () {
        return xmlContent.getElementsByTagName("version")[0].text;
    }

    this.getType = function () {
        return this.getXmlVersion() >= 1.2 ? xmlContent.attributes.getNamedItem("type").text : Updater.TypeEnum.Update;
    }

    this.getNotification = function () {
        return this.getXmlVersion() >= 1.2 ? xmlContent.getElementsByTagName("notification")[0].text : "";
    }

    this.getNotificationId = function () {
        return this.getXmlVersion() >= 1.2 ? xmlContent.getElementsByTagName("notification")[0].attributes.getNamedItem("id").text : "";
    }

    this.getUrl = function () {
        return xmlContent.getElementsByTagName("url")[0].text;
    }

    this.getChanges = function () {
        return xmlContent.getElementsByTagName("changes")[0].text;
    }

    this.getNotes = function () {
        return this.getXmlVersion() >= 1.1 ? xmlContent.getElementsByTagName("notes")[0].text : "";
    }

    this.getReleaseDate = function () {
        var xmlDate = xmlContent.getElementsByTagName("releaseDate")[0];
        var m_names = new Array("January", "February", "March",
                                "April", "May", "June", "July", "August", "September",
                                "October", "November", "December");

        var day, month, year;
        if (this.getXmlVersion() >= 1.2) {
            day = xmlDate.attributes.getNamedItem("day").text;
            month = parseInt(xmlDate.attributes.getNamedItem("month").text, 10) - 1;
            year = xmlDate.attributes.getNamedItem("year").text;
        }
        else {
            day = parseInt(xmlDate.childNodes[0].text, 10);
            month = parseInt(xmlDate.childNodes[1].text, 10) - 1;
            year = xmlDate.childNodes[2].text;
        }

        var sup = "";
        if (day == 1 || day == 21 || day == 31) {
            sup = "st";
        }
        else if (day == 2 || day == 22) {
            sup = "nd";
        }
        else if (day == 3 || day == 23) {
            sup = "rd";
        }
        else {
            sup = "th";
        }

        return day + "<SUP>" + sup + "</SUP> " + m_names[month] + ", " + year;
    }
}

function onTimerCheckUpdates(force) {
    if (Updater.checkForUpdate(force) || Updater.checkForNews()) {
        try {
            buildGUI(CoreTempActive);
            refreshDisplay(true);
        }
        catch (err) {
            debugLog(err.message);
        }
    }

    // Update once a week, 24H * 7 interval.
    updateTimerId = setTimeout("onTimerCheckUpdates(false)", 86400000 * 7);

}

function loadInfo(xml) {
    try {
        if (System.Gadget.Flyout.show) {
            var flyoutDoc = System.Gadget.Flyout.document;
            var xmlVer = xml.getXmlVersion();
            var version = compareVersions(xml.getVersion(), "0") > 0 ? xml.getVersion() : "N/A";
            var info = flyoutDoc.getElementById("info");
            var notes = flyoutDoc.getElementById("notes");
            var remindMeRow = flyoutDoc.getElementById("remindMeRow");
            var chkRemindMe = flyoutDoc.getElementById("chkRemindMe");
            flyoutDoc.UpdateType = xml.getType();
            flyoutDoc.CoreTempActive = CoreTempActive;
            flyoutDoc.buildGUI = buildGUI;
            flyoutDoc.refreshDisplay = refreshDisplay;
            flyoutDoc.Updater = Updater;
            flyoutDoc.getElementById("title").innerHTML = "<u>" + xml.getName() + "</u>";
            flyoutDoc.getElementById("version").innerHTML = "Version: <b>" + version + "</b>";
            flyoutDoc.getElementById("date").innerHTML = "Release date: <b>" + xml.getReleaseDate() + "</b>";
            flyoutDoc.getElementById("download").href = xml.getUrl();
            info.innerHTML = xml.getChanges();
            if (xmlVer > 1.0 && xml.getNotes().length > 0) {
                notes.innerHTML = xml.getNotes();
                notes.style.pixelHeight = Math.min(60, notes.offsetHeight);
                info.style.pixelHeight += (55 - notes.style.pixelHeight);
            }
            else {
                notes.style.display = flyoutDoc.getElementById("infoNotesSped").style.display = "none";
                info.style.pixelHeight = 265;
            }

            if (xmlVer >= 1.2 && xml.getType() == Updater.TypeEnum.News) {
                info.style.pixelHeight -= 15;
                remindMeRow.style.display = "block";
                chkRemindMe.checked = true;
            }
            else {
                remindMeRow.style.display = "none";
            }
        }
    }
    catch (err) {
        debugLog(err.message);
    }
}

function openUpdateInfo() {
    if (!System.Gadget.Flyout.show) {
        System.Gadget.Flyout.show = true;
        System.Gadget.Flyout.onShow = function () {
            if (Updater.isUpdateAvailable()) {
                loadInfo(Updater.getUpdateXml());
            }
            else {
                loadInfo(Updater.getNewsXml());
            }
        }
    }
}

function closeUpdateInfo() {
    var flyoutDoc = System.Gadget.Flyout.document;
    if (flyoutDoc.UpdateType == flyoutDoc.Updater.TypeEnum.News) {
        if (System.Gadget.Flyout.document.getElementById("chkRemindMe").checked != true) {
            flyoutDoc.Updater.saveNewsList();
        }

        flyoutDoc.Updater.reset();
        flyoutDoc.buildGUI(flyoutDoc.CoreTempActive);
        flyoutDoc.refreshDisplay(true);
    }

    System.Gadget.Flyout.show = false;
}

function updateMouseIn(label) {
    label.style.textDecoration = "underline";
}

function updateMouseOut(label) {
    label.style.textDecoration = "none";
}