namespace de.magpasulke;

using { cuid, managed } from '@sap/cds/common';

type RuleType: String(7) enum {
    match;   // rule must describe the whole input
    find;    // rule is searched inside a concatenated element string
    replace; // not implemented
}

entity RulesetHeaders: cuid, managed {
    @mandatory
    name: String(40) not null;
    @mandatory
    description: String(255) not null;
    items: Composition of many RulesetItems on items.rulesetHeader = $self;
}

entity RulesetItems: cuid, managed {
    @mandatory
    rulesetHeader: Association to RulesetHeaders not null;
    @mandatory
    targetField: String(15) not null;
    @mandatory
    rule: String(40) not null;
    @mandatory
    @assert.range
    kind: RuleType not null;
}
