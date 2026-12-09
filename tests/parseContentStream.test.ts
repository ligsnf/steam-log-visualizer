import { describe, expect, it } from 'vitest';
import { matchInstallFolder } from '../web/src/parsers/parseContentStream';

describe('matchInstallFolder', () => {
  it('reads steamapps/common folder for an appid', () => {
    const line =
      '[2026-12-05 22:56:55] AppID 4148240 starting commit from "C:\\Program Files (x86)\\Steam\\steamapps\\downloading\\4148240" to "C:\\Program Files (x86)\\Steam\\steamapps\\common\\roadtoempress2" : 18884 updated, 0 moved, 0 deleted files';
    expect(matchInstallFolder(line)).toEqual({
      appid: '4148240',
      folder: 'roadtoempress2',
    });
  });

  it('ignores unrelated lines', () => {
    expect(
      matchInstallFolder(
        '[2026-12-05 22:57:39] AppID 4148240 state changed : Fully Installed,App Running,'
      )
    ).toBeNull();
  });
});
