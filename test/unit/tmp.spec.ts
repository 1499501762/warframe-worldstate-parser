import * as chai from 'chai';

import { Tmp } from '@/models';

const expect = chai.expect;

describe('Tmp', () => {
  it('should tolerate a missing or invalid payload', () => {
    expect(() => new Tmp(undefined as unknown as string)).to.not.throw();
    expect(() => new Tmp('')).to.not.throw();
    expect(() => new Tmp('{')).to.not.throw();
  });

  it('should build defaults when pgr and sfn are absent', () => {
    const tmp = new Tmp(JSON.stringify({}), { locale: 'en' }, 1234567);

    expect(tmp.sentientOutposts.active).to.equal(false);
    expect(tmp.kinepage.message).to.equal('');
    expect(tmp.kinepage.timestamp.getTime()).to.equal(1234567 * 1000);
  });

  it('should parse the full payload', () => {
    const tmp = new Tmp(
      JSON.stringify({
        sfn: 0,
        pgr: { ts: 1700000000, en: 'hello' },
        fbst: { a: 1700000000, e: 1700003600, n: 1700007200 },
        QTCCFloofCount: 5,
        QTCCFloofLimit: 10,
      }),
      { locale: 'en' }
    );

    expect(tmp.sentientOutposts).to.exist;
    expect(tmp.kinepage.message).to.equal('hello');
    expect(tmp.kinepage.timestamp.toISOString()).to.equal(
      '2023-11-14T22:13:20.000Z'
    );
    expect(tmp.faceoffBonus?.activation.getTime()).to.equal(1700000000 * 1000);
    expect(tmp.questToConquerCancer).to.deep.equal({ count: 5, goal: 10 });
  });
});
