const fs = require('fs');
const path = require('path');
const { withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const TARGET = 'ExpoWidgetsTarget';
const CATALOG = 'Assets.xcassets';
const SOURCE = path.join('assets', 'widget', CATALOG);

/**
 * Gives the Live Activity's widget extension an asset catalog (assets/widget/Assets.xcassets): the
 * coaches' pictures (Tali and Tala, going and done) for the daily goal card. The extension only draws
 * SF Symbols or catalog images (`<Image assetName>`); a picture copied into the App Group folder
 * and drawn with `uiImage` came out as a gray square on a phone, twice. expo-widgets builds the target but has no way
 * to add resources, so this copies the catalog next to the target's sources and adds it to the
 * target's Resources phase.
 *
 * List it BEFORE `expo-widgets` in app.json: a later plugin's mod runs first, and this one needs the
 * target to exist already.
 */
module.exports = function withWidgetAssets(config) {
  config = withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const targetKey = project.findTargetKey(TARGET);
    if (!targetKey) throw new Error(`with-widget-assets: the ${TARGET} target doesn't exist yet; list this plugin before expo-widgets in app.json.`);
    if (project.hasFile(CATALOG)) return mod;

    // The target's own Resources phase (xcode's helpers match the first "Resources" phase of any
    // target, which is the app's, so the references are written by hand).
    const phases = project.hash.project.objects.PBXResourcesBuildPhase ?? {};
    const ownPhase = () => project.pbxNativeTargetSection()[targetKey].buildPhases.map((phase) => phase.value).find((key) => phases[key]);
    if (!ownPhase()) project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', targetKey);
    const phaseKey = ownPhase();

    const fileRef = project.generateUuid();
    const buildFile = project.generateUuid();
    project.pbxFileReferenceSection()[fileRef] = { isa: 'PBXFileReference', lastKnownFileType: 'folder.assetcatalog', path: CATALOG, sourceTree: '"<group>"' };
    project.pbxFileReferenceSection()[`${fileRef}_comment`] = CATALOG;
    project.pbxBuildFileSection()[buildFile] = { isa: 'PBXBuildFile', fileRef, fileRef_comment: CATALOG };
    project.pbxBuildFileSection()[`${buildFile}_comment`] = `${CATALOG} in Resources`;
    phases[phaseKey].files.push({ value: buildFile, comment: `${CATALOG} in Resources` });
    project.getPBXGroupByKey(project.findPBXGroupKey({ name: TARGET })).children.push({ value: fileRef, comment: CATALOG });
    return mod;
  });
  return withDangerousMod(config, [
    'ios',
    (mod) => {
      const from = path.join(mod.modRequest.projectRoot, SOURCE);
      const to = path.join(mod.modRequest.platformProjectRoot, TARGET, CATALOG);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.cpSync(from, to, { recursive: true });
      return mod;
    },
  ]);
};
