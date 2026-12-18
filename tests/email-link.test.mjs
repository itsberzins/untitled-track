import test from 'node:test'
import assert from 'node:assert/strict'
import {readSignInLink} from '../src/emailLink.ts'
const project = 'https://example.supabase.co'
const path = '/auth/v1/verify?token=fictional&type=magiclink'
test('reads only a sign-in token issued at this project endpoint', () => {
    assert.equal(readSignInLink(project + path, project), 'fictional')
    for (const link of ['invalid', 'https://other.example' + path, project + '/other' + path,
        project + path.replace('magiclink','recovery'), project + path.replace('fictional','')]) {
        assert.throws(() => readSignInLink(link, project))
    }
})
